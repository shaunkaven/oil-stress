from pathlib import Path

from oilstress.storage.atomic import read_json, write_json_atomic


def test_write_json_atomic_round_trips_payload(tmp_path: Path) -> None:
    target = tmp_path / "derived" / "latest" / "status.json"
    payload = {"status": "ok", "values": [1, 2, 3]}

    write_json_atomic(target, payload)

    assert read_json(target) == payload
    assert not list(target.parent.glob("*.tmp"))

