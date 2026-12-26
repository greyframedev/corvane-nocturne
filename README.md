# Corvane Nocturne

A dark 3D car website for an imaginary brand. Plain HTML, CSS and JavaScript with Three.js and Motion (Framer Motion for plain JavaScript). There is nothing to install or build. Both libraries and the font load from the web, so you need to be online.

## Run it in VS Code

1. Open this folder in VS Code.
2. Install the "Live Server" extension.
3. Right-click `index.html` and choose "Open with Live Server".

Double-clicking `index.html` won't show the 3D car, because browsers block JavaScript modules opened straight from disk.

## Put it on GitHub

Create an empty repository on github.com, then run this in the VS Code terminal with your own address:

```
git init
git add .
git commit -m "Corvane Nocturne site"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
git push -u origin main
```

## Host it on Vercel

1. In Vercel choose Add New, then Project, and import the repository.
2. Set Framework Preset to "Other". Leave the build command and output directory empty.
3. Deploy. Every later push to `main` updates the site.

## What is where

| File | What to change there |
| --- | --- |
| `index.html` | Headings and text |
| `style.css` | Colours (top of the file), type and layout |
| `app.js` | Specs, shop items, events and wheel finishes (top of the file), camera path, engine sound |
| `car.js` | The car's shape, lamps, wheels and paint colours |
| `objects.js` | The gear lever, clock, key and desk model |

The enquiry form is a sample and sends nothing. The brand, figures, prices and dates are invented.
