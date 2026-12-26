# The streets' photographed surfaces and detailed models

Source files are not kept here (data/street/CREDITS.md says where each is from). In order, with Blender 5 and a Python that has Pillow and numpy:

    node tools/street/surfaces.mjs <Poly Haven textures>
    # one <name>.item.json a vehicle, from the entries of vehicles.json
    blender -b --factory-startup --python tools/street/bake.py -- <item.json> <models> <vehicles out>
    blender -b --factory-startup --python tools/street/people.py -- tools/street/people.json <avatars> <people out> [name ...]
    python -I tools/street/pack.py <vehicles out> <people out> <avatars> data/street
    blender -b --factory-startup --python tools/street/rooms.py -- <people out> <avatars> <vehicles out> <air conditioner.glb> <rooms out> [number ...]
    python -I tools/street/front.py <rooms out> data/street

Manhattan's own vehicles and props: bake each entry of newyork.json the same way, then

    python -I tools/street/city.py newyork <vehicles out> <newyork out> data/street

The rare cars (rare.json; `<type>` is g, nine, bull, saloon or grand): put each model in one folder as `<type>.glb`, then

    blender -b --factory-startup --python tools/street/rare_strip.py -- tools/street/rare.json <type> <models> <stripped>
    blender -b --factory-startup --python tools/street/bake.py -- <stripped>/<type>.item.json <stripped> <baked>
    node tools/street/rare.mjs <baked> data/street

The first step takes every maker's mark off. A new model needs its own entry in rare.json (what to drop, what each part is, boxes round the badges), and its renders looked at from close by: nose, tail, sides, wheels.
