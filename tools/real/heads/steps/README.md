# Small steps between the pictures and the files

They were made for one folder of work (`W` at the top of each: pictures of a person in `photo/ID/`, what the game measured in `gb/`); set `HEADS_WORK` to another one.

- `cloth_talk.py ID [-write]`: somebody's clothes cut out of the photograph of the talk itself, when nobody has drawn them alone (`cloth.png`, `cloth-a.png`, and the field they cover in the wide view). Needs the marks of both faces. `under=1`: what hair hides is laid together from the cloth one sees (`print=1`: from pieces of the print).
- `stripgrid.py ID OUT`: the strip of a standing collar as a net over the wide picture. Lines that crowd together are a step in it.
- `spots.py ID OUT x,y,w …`: pieces of the photograph and of our picture, one above the other, at the same places of the face.
- `eyespot.py ID …`: both eyes, the photograph's above, ours below.
- `eyecmp.py OUT ID …`: the same, larger, for one look at iris, whites and lids.
- `irisfit.py [-n] ID …`: irises as brown as in the photograph, measured at the rim, at the sides and below; writes the three colours into `people.ts` (`-n`: only says them). Once more after the next picture.
- `tonemap.py ID …`: the skin's colours at fourteen named places, and how strong what is fine is there, photograph and ours.
