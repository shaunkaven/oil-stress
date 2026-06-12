"""Scenario request/response dataclasses for deterministic calculations."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ScenarioInput:
    """Minimal scenario input used in the first implementation slice."""

    current_inventory_mmbbl: float
    floor_mmbbl: float
    baseline_draw_mmbbl_per_week: float
    import_loss_mbd: float = 0.0
    spr_release_mbd: float = 0.0
    export_reduction_mbd: float = 0.0
    demand_response_mbd: float = 0.0


@dataclass(frozen=True)
class ScenarioOutput:
    """Scenario result returned by the calculation engine."""

    adjusted_draw_mmbbl_per_week: float
    weeks_to_floor: float | None
    buffer_mmbbl: float

