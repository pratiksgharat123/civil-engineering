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
