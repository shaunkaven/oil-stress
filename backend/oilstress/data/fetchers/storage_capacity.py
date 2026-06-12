"""EIA crude oil storage capacity baseline fetcher."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from typing import Any
from xml.etree import ElementTree as ET
from zipfile import ZipFile
import re

from oilstress.data.http import fetch_bytes
from oilstress.data.manifest import append_raw_manifest, sha256_bytes
from oilstress.paths import DataPaths
from oilstress.settings import load_settings
from oilstress.storage.atomic import write_json_atomic

STORAGE_CAPACITY_URL = "https://www.eia.gov/petroleum/storagecapacity/crudeoilstorage.xlsx"

SHEET_REGION_IDS = {
    "US": "us",
    "PADD 1": "padd1",
    "PADD 2": "padd2",
    "Cushing": "cushing",
    "PADD 3": "padd3",
    "PADD 4": "padd4",
    "PADD 5": "padd5",
}

REGION_LABELS = {
    "us": "United States",
    "padd1": "PADD 1 East Coast",
    "padd2": "PADD 2 Midwest",
    "padd3": "PADD 3 Gulf Coast",
    "padd4": "PADD 4 Rocky Mountain",
    "padd5": "PADD 5 West Coast",
    "cushing": "Cushing, OK",
}

ROW_LABELS = {
    "working_capacity_mmbbl": (
        "Sum of Working Storage Capacity and Stocks in Transit",
        "Refinery and Tank and Underground Working Storage Capacity",
        "Tank Working Storage Capacity",
    ),
    "net_available_shell_capacity_mmbbl": (
        "Refinery and Tank and Underground Net Available Shell Storage Capacity",
        "Tank Net Available Shell Storage Capacity",
    ),
}

NS = {
    "a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}


def _excel_serial_to_date(value: str) -> str:
    parsed = int(float(value))
    return (date(1899, 12, 30) + timedelta(days=parsed)).isoformat()


def _column_name(cell_ref: str) -> str:
    match = re.match(r"([A-Z]+)", cell_ref)
    if not match:
        raise ValueError(f"Invalid Excel cell reference: {cell_ref}")
    return match.group(1)


def _shared_strings(workbook: ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in workbook.namelist():
        return []
    root = ET.fromstring(workbook.read("xl/sharedStrings.xml"))
    strings = []
    for item in root.findall("a:si", NS):
        text = "".join(node.text or "" for node in item.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t"))
        strings.append(text)
    return strings


def _cell_value(cell: ET.Element, shared_strings: list[str]) -> str:
    value = cell.find("a:v", NS)
    if value is None or value.text is None:
        return ""
    if cell.attrib.get("t") == "s":
        return shared_strings[int(value.text)]
    return value.text


def _rows_by_label(sheet: ET.Element, shared_strings: list[str]) -> tuple[dict[str, str], dict[str, dict[str, str]]]:
    date_columns: dict[str, str] = {}
    labeled_rows: dict[str, dict[str, str]] = {}
    for row in sheet.findall("a:sheetData/a:row", NS):
        cells = row.findall("a:c", NS)
        if not cells:
            continue
        row_values = {_column_name(cell.attrib["r"]): _cell_value(cell, shared_strings) for cell in cells}
        label = row_values.get("A", "").strip()
        if row.attrib.get("r") == "4":
            date_columns = {column: _excel_serial_to_date(value) for column, value in row_values.items() if column != "A" and value}
        elif label:
            labeled_rows[label] = row_values
    return date_columns, labeled_rows


def _numeric_cell(row: dict[str, str], column: str) -> float | None:
    value = row.get(column)
    if value in (None, "", "--", "NA", "W"):
        return None
    try:
        return round(float(value) / 1000.0, 3)
    except ValueError:
        return None


def _find_row(labeled_rows: dict[str, dict[str, str]], candidates: tuple[str, ...]) -> dict[str, str] | None:
    for label, row in labeled_rows.items():
        if any(label.startswith(candidate) for candidate in candidates):
            return row
    return None


def parse_storage_capacity_xlsx(path: Path) -> dict[str, Any]:
    """Parse EIA crude storage capacity workbook into a normalized baseline."""

    records = []
    with ZipFile(path) as workbook:
        shared_strings = _shared_strings(workbook)
        rels = ET.fromstring(workbook.read("xl/_rels/workbook.xml.rels"))
        rel_map = {rel.attrib["Id"]: rel.attrib["Target"].lstrip("/") for rel in rels}
        workbook_root = ET.fromstring(workbook.read("xl/workbook.xml"))

        for sheet_meta in workbook_root.find("a:sheets", NS):
            sheet_name = sheet_meta.attrib["name"]
            region_id = SHEET_REGION_IDS.get(sheet_name)
            if not region_id:
                continue
            rel_id = sheet_meta.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
            target = rel_map[rel_id]
            sheet_path = target if target.startswith("xl/") else f"xl/{target}"
            sheet = ET.fromstring(workbook.read(sheet_path))
            date_columns, labeled_rows = _rows_by_label(sheet, shared_strings)
            if not date_columns:
                continue
            latest_column = max(date_columns, key=lambda column: date_columns[column])
            record: dict[str, Any] = {
                "region_id": region_id,
                "label": REGION_LABELS[region_id],
                "as_of_date": date_columns[latest_column],
                "unit": "MMbbl",
                "source_id": "eia_storage_capacity",
                "source_confidence": "OFFICIAL",
            }
            for field, labels in ROW_LABELS.items():
                row = _find_row(labeled_rows, labels)
                record[field] = _numeric_cell(row, latest_column) if row is not None else None
            records.append(record)

    generated_at = datetime.now(UTC).isoformat()
    return {
        "generated_at_utc": generated_at,
        "source": {
            "source_id": "eia_storage_capacity",
            "label": "EIA Working and Net Available Shell Storage Capacity",
            "url": STORAGE_CAPACITY_URL,
            "status": "discontinued_latest_available",
            "note": "EIA discontinued this report after the March 2024 release. Values are used as a static working-capacity baseline.",
        },
        "records": sorted(records, key=lambda item: item["region_id"]),
    }


def fetch_storage_capacity() -> list[dict[str, object]]:
    """Fetch and parse the latest available EIA crude storage capacity workbook."""

    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    paths.ensure_base_dirs()
    response = fetch_bytes(STORAGE_CAPACITY_URL)
    fetch_date = datetime.now(UTC).date().isoformat()
    raw_path = paths.raw / "eia" / "storage_capacity" / f"{fetch_date}_crudeoilstorage.xlsx"
    raw_path.parent.mkdir(parents=True, exist_ok=True)
    raw_path.write_bytes(response.content)

    manifest = append_raw_manifest(
        paths.root,
        {
            "source_id": "eia_storage_capacity",
            "source_confidence": "OFFICIAL",
            "metric_id": "crude_storage_capacity",
            "source_key": "crudeoilstorage",
            "source_url": STORAGE_CAPACITY_URL,
            "local_path": str(raw_path),
            "http_status": response.status,
            "content_type": response.content_type,
            "content_length": len(response.content),
            "sha256": sha256_bytes(response.content),
            "etag": response.etag,
            "last_modified": response.last_modified,
            "parser": "eia_storage_capacity_xlsx_v1",
            "parser_status": "parsed",
        },
    )

    normalized = parse_storage_capacity_xlsx(raw_path)
    write_json_atomic(paths.normalized / "capacity" / "crude_storage_capacity.json", normalized)
    return [manifest]
