"""Basic staircase dimensions for preliminary civil engineering design."""

from dataclasses import dataclass
from math import atan2, degrees
from typing import Optional


@dataclass(frozen=True)
class StaircaseDesign:
    """Calculated dimensions and comfort checks for a flight of stairs."""

    floor_height_mm: float
    number_of_risers: int
    number_of_treads: int
    riser_height_mm: float
    tread_depth_mm: float
    total_going_mm: float
    pitch_degrees: float
    twice_riser_plus_tread_mm: float


def _positive(name: str, value: float) -> float:
    if value <= 0:
        raise ValueError(f"{name} must be greater than zero")
    return value


def design_staircase(
    floor_height_mm: float,
    preferred_riser_mm: float = 175.0,
    tread_depth_mm: Optional[float] = None,
) -> StaircaseDesign:
    """Calculate a preliminary straight-flight staircase.

    The number of risers is rounded from the floor-to-floor height. Treads
    are assumed to be one fewer than risers. No landing, stringer, headroom,
    waist-slab, structural reinforcement, or code-specific details are included.

    Args:
        floor_height_mm: Vertical floor-to-floor height in millimetres.
        preferred_riser_mm: Desired riser height in millimetres.
        tread_depth_mm: Tread going in millimetres. If omitted, it is estimated
            from the calculated riser using an initial 2R + T target of 630 mm.

    Returns:
        StaircaseDesign with dimensions and a preliminary comfort metric.

    Raises:
        ValueError: If any dimension is not positive.
    """
    floor_height_mm = _positive("floor_height_mm", floor_height_mm)
    preferred_riser_mm = _positive("preferred_riser_mm", preferred_riser_mm)

    number_of_risers = max(1, round(floor_height_mm / preferred_riser_mm))
    riser_height_mm = floor_height_mm / number_of_risers
    number_of_treads = number_of_risers - 1

    if tread_depth_mm is None:
        tread_depth_mm = 630.0 - 2.0 * riser_height_mm
    tread_depth_mm = _positive("tread_depth_mm", tread_depth_mm)

    total_going_mm = number_of_treads * tread_depth_mm
    pitch_degrees = degrees(atan2(riser_height_mm, tread_depth_mm))
    comfort_metric = 2.0 * riser_height_mm + tread_depth_mm

    return StaircaseDesign(
        floor_height_mm=floor_height_mm,
        number_of_risers=number_of_risers,
        number_of_treads=number_of_treads,
        riser_height_mm=riser_height_mm,
        tread_depth_mm=tread_depth_mm,
        total_going_mm=total_going_mm,
        pitch_degrees=pitch_degrees,
        twice_riser_plus_tread_mm=comfort_metric,
    )


def print_design(design: StaircaseDesign) -> None:
    """Print staircase dimensions in a readable engineering format."""
    print("Basic staircase design (preliminary only)")
    print(f"Floor height: {design.floor_height_mm:.1f} mm")
    print(f"Risers: {design.number_of_risers}")
    print(f"Treads: {design.number_of_treads}")
    print(f"Riser height: {design.riser_height_mm:.1f} mm")
    print(f"Tread depth: {design.tread_depth_mm:.1f} mm")
    print(f"Total going: {design.total_going_mm:.1f} mm")
    print(f"Pitch angle: {design.pitch_degrees:.1f} degrees")
    print(
        "2R + T: "
        f"{design.twice_riser_plus_tread_mm:.1f} mm "
        "(typical reference range: 600-650 mm)"
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Calculate preliminary dimensions for a straight staircase."
    )
    parser.add_argument(
        "floor_height_mm",
        type=float,
        help="Floor-to-floor height in millimetres",
    )
    parser.add_argument(
        "--riser",
        type=float,
        default=175.0,
        help="Preferred riser height in millimetres (default: 175)",
    )
    parser.add_argument(
        "--tread",
        type=float,
        help="Tread depth in millimetres (default: 630 - 2R)",
    )
    args = parser.parse_args()

    try:
        print_design(
            design_staircase(
                args.floor_height_mm,
                args.riser,
                args.tread,
            )
        )
    except ValueError as exc:
        parser.error(str(exc))
