"""Stable constants shared across backend modules."""

from __future__ import annotations

from enum import StrEnum


class Confidence(StrEnum):
    """Source confidence labels required by the product specification."""

    OFFICIAL = "OFFICIAL"
    PREVIEW = "PREVIEW"
    MARKET = "MARKET"
    SHIPPING_ESTIMATE = "SHIPPING_ESTIMATE"
    SCENARIO = "SCENARIO"
    CONFIG_ASSUMPTION = "CONFIG_ASSUMPTION"
    DERIVED = "DERIVED"


INVENTORY_UNIT = "MMbbl"
FLOW_UNIT = "mb/d"
PERCENT_UNIT = "percent"

CORE_INVENTORY_METRICS = (
    "spr_crude_stocks",
    "commercial_crude_ex_spr",
    "total_crude_including_spr",
    "cushing_crude_stocks",
    "gasoline_stocks",
    "distillate_stocks",
    "jet_fuel_stocks",
    "total_petroleum_including_spr",
    "total_petroleum_excluding_spr",
)

FLOW_METRICS = (
    "crude_imports",
    "crude_exports",
    "net_crude_imports",
    "crude_production",
    "refinery_crude_inputs",
    "refinery_utilization",
    "total_product_supplied",
)

