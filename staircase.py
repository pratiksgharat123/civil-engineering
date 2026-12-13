"""Preliminary staircase geometry and reinforced-concrete design."""

from dataclasses import asdict, dataclass
from math import atan2, degrees
from typing import Dict, Optional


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


@dataclass(frozen=True)
class AdvancedStaircaseDesign:
    """Geometry, loading, reinforcement, and Indian code check summary."""

    geometry: StaircaseDesign
    width_mm: float
    waist_slab_mm: float
    effective_span_mm: float
    landing_width_mm: float
    headroom_mm: float
    live_load_kn_m2: float
    total_load_kn_m2: float
    factored_load_kn_m2: float
    design_moment_kn_m_per_m: float
    effective_depth_mm: float
    required_steel_mm2_per_m: float
    main_bar_dia_mm: int
    main_bar_spacing_mm: int
    distribution_steel_mm2_per_m: float
    checks: Dict[str, bool]
    messages: Dict[str, str]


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


def design_advanced_staircase(
    floor_height_mm: float,
    preferred_riser_mm: float = 175.0,
    tread_depth_mm: float = 250.0,
    width_mm: float = 1000.0,
    waist_slab_mm: float = 150.0,
    landing_width_mm: float = 1200.0,
    headroom_mm: float = 2100.0,
    effective_span_mm: Optional[float] = None,
    live_load_kn_m2: float = 3.0,
    finishes_kn_m2: float = 1.0,
    fck_mpa: float = 25.0,
    fy_mpa: float = 500.0,
    cover_mm: float = 25.0,
    bar_dia_mm: int = 12,
) -> AdvancedStaircaseDesign:
    """Perform preliminary staircase and waist-slab reinforced-concrete design.

    Loading follows a one-metre strip of waist slab. Flexural steel is based on
    the rectangular singly reinforced section provisions of IS 456.
    This output is for conceptual/preliminary design and not a construction
    drawing or substitute for a licensed structural engineer.
    """
    geometry = design_staircase(floor_height_mm, preferred_riser_mm, tread_depth_mm)
    width_mm = _positive("width_mm", width_mm)
    waist_slab_mm = _positive("waist_slab_mm", waist_slab_mm)
    landing_width_mm = _positive("landing_width_mm", landing_width_mm)
    headroom_mm = _positive("headroom_mm", headroom_mm)
    live_load_kn_m2 = _positive("live_load_kn_m2", live_load_kn_m2)
    finishes_kn_m2 = max(0.0, finishes_kn_m2)
    fck_mpa = _positive("fck_mpa", fck_mpa)
    fy_mpa = _positive("fy_mpa", fy_mpa)
    cover_mm = max(0.0, cover_mm)
    bar_dia_mm = int(bar_dia_mm)
    if bar_dia_mm not in (8, 10, 12, 16, 20):
        raise ValueError("bar_dia_mm must be 8, 10, 12, 16, or 20")

    effective_span_mm = (
        geometry.total_going_mm
        if effective_span_mm is None
        else _positive("effective_span_mm", effective_span_mm)
    )
    effective_depth_mm = waist_slab_mm - cover_mm - bar_dia_mm / 2.0
    if effective_depth_mm <= 0:
        raise ValueError("cover and bar size leave no effective slab depth")

    sloping_length_mm = (
        (tread_depth_mm * tread_depth_mm + geometry.riser_height_mm ** 2) ** 0.5
    )
    waist_self_kn_m2 = waist_slab_mm / 1000.0 * (
        sloping_length_mm / tread_depth_mm
    ) * 25.0
    step_self_kn_m2 = 0.5 * geometry.riser_height_mm / 1000.0 * 25.0
    total_service_load_kn_m2 = (
        waist_self_kn_m2 + step_self_kn_m2 + finishes_kn_m2 + live_load_kn_m2
    )
    factored_load_kn_m2 = 1.5 * total_service_load_kn_m2

    span_m = effective_span_mm / 1000.0
    design_moment_kn_m_per_m = factored_load_kn_m2 * span_m ** 2 / 8.0

    b_mm = 1000.0
    d_mm = effective_depth_mm
    mu_nmm = design_moment_kn_m_per_m * 1e6
    root = 1.0 - 4.598 * mu_nmm / (fck_mpa * b_mm * d_mm ** 2)
    if root < 0:
        required_steel = float("inf")
    else:
        required_steel = (
            0.5 * fck_mpa / fy_mpa
            * (1.0 - root ** 0.5)
            * b_mm * d_mm
        )

    if required_steel == float("inf"):
        main_bar_spacing = 0
    else:
        bar_area = 3.141592653589793 * bar_dia_mm ** 2 / 4.0
        main_bar_spacing = max(1, int(min(300.0, bar_area * 1000.0 / required_steel)))

    distribution_steel = 0.0012 * b_mm * waist_slab_mm
    comfort = 600.0 <= geometry.twice_riser_plus_tread_mm <= 650.0
    riser_ok = 150.0 <= geometry.riser_height_mm <= 180.0
    tread_ok = 250.0 <= geometry.tread_depth_mm <= 300.0
    pitch_ok = geometry.pitch_degrees <= 42.0
    headroom_ok = headroom_mm >= 2100.0
    steel_ok = required_steel != float("inf")

    checks = {
        "comfort_blondel": comfort,
        "riser": riser_ok,
        "tread": tread_ok,
        "pitch": pitch_ok,
        "headroom": headroom_ok,
        "flexural_steel": steel_ok,
    }
    messages = {
        "comfort_blondel": "2R + T should generally be 600-650 mm",
        "riser": "Preliminary residential riser range: 150-180 mm",
        "tread": "Preliminary residential tread range: 250-300 mm",
        "pitch": "Pitch is checked against a 42 degree preliminary limit",
        "headroom": "Minimum clear headroom is taken as 2100 mm",
        "flexural_steel": "Waist-slab singly reinforced section check",
    }

    return AdvancedStaircaseDesign(
        geometry=geometry,
        width_mm=width_mm,
        waist_slab_mm=waist_slab_mm,
        effective_span_mm=effective_span_mm,
        landing_width_mm=landing_width_mm,
        headroom_mm=headroom_mm,
        live_load_kn_m2=live_load_kn_m2,
        total_load_kn_m2=total_service_load_kn_m2,
        factored_load_kn_m2=factored_load_kn_m2,
        design_moment_kn_m_per_m=design_moment_kn_m_per_m,
        effective_depth_mm=effective_depth_mm,
        required_steel_mm2_per_m=required_steel,
        main_bar_dia_mm=bar_dia_mm,
        main_bar_spacing_mm=main_bar_spacing,
        distribution_steel_mm2_per_m=distribution_steel,
        checks=checks,
        messages=messages,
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


def print_advanced_design(design: AdvancedStaircaseDesign) -> None:
    """Print geometry and preliminary RCC waist-slab design."""
    print_design(design.geometry)
    print(f"Width: {design.width_mm:.1f} mm")
    print(f"Waist slab: {design.waist_slab_mm:.1f} mm")
    print(f"Effective span: {design.effective_span_mm:.1f} mm")
    print(f"Landing width: {design.landing_width_mm:.1f} mm")
    print(f"Headroom: {design.headroom_mm:.1f} mm")
    print(f"Service load: {design.total_load_kn_m2:.2f} kN/m2")
    print(f"Factored load: {design.factored_load_kn_m2:.2f} kN/m2")
    print(f"Design moment: {design.design_moment_kn_m_per_m:.2f} kN.m/m")
    print(f"Effective depth: {design.effective_depth_mm:.1f} mm")
    if design.required_steel_mm2_per_m == float("inf"):
        print("Required steel: section too shallow or depth insufficient")
    else:
        print(
            "Main steel: "
            f"{design.main_bar_dia_mm} mm at "
            f"{design.main_bar_spacing_mm} mm c/c "
            f"(Ast required {design.required_steel_mm2_per_m:.0f} mm2/m)"
        )
    print(
        "Distribution steel: "
        f"minimum {design.distribution_steel_mm2_per_m:.0f} mm2/m"
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Calculate preliminary straight-staircase geometry and RCC design."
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
    parser.add_argument("--width", type=float, default=1000.0)
    parser.add_argument("--waist", type=float, default=150.0)
    parser.add_argument("--landing", type=float, default=1200.0)
    parser.add_argument("--headroom", type=float, default=2100.0)
    parser.add_argument("--span", type=float)
    parser.add_argument("--live-load", type=float, default=3.0)
    parser.add_argument("--finishes", type=float, default=1.0)
    parser.add_argument("--fck", type=float, default=25.0)
    parser.add_argument("--fy", type=float, default=500.0)
    parser.add_argument("--cover", type=float, default=25.0)
    parser.add_argument("--bar-dia", type=int, default=12)
    parser.add_argument(
        "--advanced",
        action="store_true",
        help="Include preliminary RCC waist-slab calculations",
    )
    args = parser.parse_args()

    try:
        if args.advanced:
            print_advanced_design(
                design_advanced_staircase(
                    args.floor_height_mm,
                    args.riser,
                    args.tread if args.tread is not None else 250.0,
                    args.width,
                    args.waist,
                    args.landing,
                    args.headroom,
                    args.span,
                    args.live_load,
                    args.finishes,
                    args.fck,
                    args.fy,
                    args.cover,
                    args.bar_dia,
                )
            )
        else:
            print_design(
                design_staircase(
                    args.floor_height_mm,
                    args.riser,
                    args.tread,
                )
            )
    except ValueError as exc:
        parser.error(str(exc))
