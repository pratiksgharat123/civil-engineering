# civil-engineering
Civil engineering resources, calculations, and project tools

## Basic staircase design

`staircase.py` provides preliminary dimensions for a straight staircase:

```bash
python3 staircase.py 3000
python3 staircase.py 3000 --riser 150 --tread 300
```

The calculation uses:

- number of risers = rounded floor height / preferred riser height
- exact riser height = floor height / number of risers
- number of treads = number of risers - 1
- default tread depth = 630 - 2R

Run the unit tests with:

```bash
python3 -m unittest discover -s tests -v
```

This is a conceptual tool for early-stage design only. It does not replace
local building-code checks or detailed structural, fire-safety, accessibility,
headroom, and construction review.

## Advanced Indian staircase calculator

Open `index.html` directly in a browser or serve the repository locally:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

The browser calculator provides:

- riser, tread, going, pitch, Blondel `2R + T`, and headroom checks;
- preliminary waist-slab loads and factored simply supported design moment;
- IS 456-style singly reinforced flexural steel and distribution steel estimates;
- plan and elevation SVG drawings;
- printable browser output and downloadable combined SVG.

The Python advanced calculation is also available from the CLI:

```bash
python3 staircase.py 3000 --advanced --riser 175 --tread 250 --span 4000
```

Indian reference basis: NBC 2016 for occupancy-related stair provisions and
IS 456:2000 / IS 875 for RCC and loading concepts. The web and Python tools are
preliminary and must not be used for construction without project-specific
review, code checking, load analysis, deflection/serviceability, support details,
and certification by a qualified engineer.
