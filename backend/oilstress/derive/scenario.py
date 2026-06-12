"""Scenario calculation helpers.

The first implementation slice uses a transparent balance overlay:

adjusted weekly draw = baseline draw
  + import loss
  - SPR release
  - export reduction
  - demand response

Daily mb/d values are converted to weekly MMbbl with a factor of seven.
"""

from __future__ import annotations

from oilstress.models.scenario import ScenarioInput, ScenarioOutput

DAYS_PER_WEEK = 7.0


def calculate_weeks_to_floor(current_mmbbl: float, floor_mmbbl: float, draw_mmbbl_per_week: float) -> float | None:
    """Return weeks to floor, or None when inventory is not drawing."""

    buffer = current_mmbbl - floor_mmbbl
    if buffer <= 0:
        return 0.0
    if draw_mmbbl_per_week <= 0:
        return None
    return buffer / draw_mmbbl_per_week


def run_scenario(scenario: ScenarioInput) -> ScenarioOutput:
    """Run the initial crude-balance scenario model."""

    shock_mmbbl_per_week = (
        scenario.import_loss_mbd
        - scenario.spr_release_mbd
        - scenario.export_reduction_mbd
        - scenario.demand_response_mbd
    ) * DAYS_PER_WEEK
    adjusted_draw = scenario.baseline_draw_mmbbl_per_week + shock_mmbbl_per_week
    buffer = scenario.current_inventory_mmbbl - scenario.floor_mmbbl
    return ScenarioOutput(
        adjusted_draw_mmbbl_per_week=adjusted_draw,
        weeks_to_floor=calculate_weeks_to_floor(
            scenario.current_inventory_mmbbl,
            scenario.floor_mmbbl,
            adjusted_draw,
        ),
        buffer_mmbbl=buffer,
    )

