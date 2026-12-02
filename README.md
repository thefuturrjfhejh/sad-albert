<p align="center">
  <a href="https://thefuturrjfhejh.github.io/sad-albert/"><img src="card.jpg" alt="Introducing Sad Albert Pro Max Ultra" width="100%"></a>
</p>

<h1 align="center">Sad Albert Pro Max Ultra</h1>

<p align="center">
  <b>An Apple-keynote-style launch for one very sad human.</b><br>
  18 years old. 19.5K posts. Sad until AGI.
</p>

<p align="center">
  <a href="https://thefuturrjfhejh.github.io/sad-albert/"><img src="https://img.shields.io/badge/Open_the_site-%E2%86%92-ffffff?style=for-the-badge&labelColor=000000" alt="Open the site"></a>
  <a href="https://x.com/SadAlbert10"><img src="https://img.shields.io/badge/Follow-@SadAlbert10-000000?style=for-the-badge&logo=x&logoColor=white" alt="Follow @SadAlbert10 on X"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/frameworks-0-a58bff?style=flat-square" alt="0 frameworks">
  <img src="https://img.shields.io/badge/libraries-0-ff7ab8?style=flat-square" alt="0 libraries">
  <img src="https://img.shields.io/badge/WebGL-custom_shaders-5ec8ff?style=flat-square" alt="Custom WebGL shaders">
  <img src="https://img.shields.io/badge/built_with-Claude_Code-d97757?style=flat-square" alt="Built with Claude Code">
  <img src="https://img.shields.io/badge/mood-sad-74c4ef?style=flat-square" alt="Mood: sad">
</p>

<br>

<p align="center">
  <img src="readme/hero.gif" width="100%" alt="Scrolling through the letters of Sad Albert into a painted landscape that splits into 3D layers">
</p>

<p align="center"><sub>Fly through the title. Land in a painting. Watch it come apart.</sub></p>

<br>

## The scroll

Every section is driven by your scroll position. No autoplay, no video tricks: it all renders live.

<table>
  <tr>
    <td width="50%"><img src="readme/01-title.jpg" alt="Title screen"><br><b>01 · Introducing.</b> The title is a window. You scroll through the A.</td>
    <td width="50%"><img src="readme/03-caption.jpg" alt="Painted landscape with a caption"><br><b>02 · The painting.</b> A crying cloud, live rain, a falling tear and one coping cat.</td>
  </tr>
  <tr>
    <td><img src="readme/04-exploded.jpg" alt="The painting split into floating 3D layers"><br><b>03 · Five layers of sadness.</b> The painting explodes into 3D, layer by layer.</td>
    <td><img src="readme/05-intro.jpg" alt="Intro text lighting up word by word"><br><b>04 · Hi, I'm Sad Albert.</b> The intro lights up one word at a time.</td>
  </tr>
  <tr>
    <td><img src="readme/06-chip.jpg" alt="SA10 chip with stats wired to it"><br><b>05 · The SA10 chip.</b> Our most emotional chip ever. Circuit traces wire up the stats.</td>
    <td><img src="readme/10-fleet.jpg" alt="The Sad Albert Salvage Division ship over an eclipse city"><br><b>06 · The fleet.</b> The Salvage Division ship crosses an eclipse, engines firing.</td>
  </tr>
</table>

<br>

<p align="center">
  <img src="readme/worlds.gif" width="100%" alt="Four renders switching with liquid, shutter and hyper-zoom shader transitions">
</p>

<p align="center"><sub>Four worlds, three shader transitions: liquid burn, four-panel shutters, chromatic hyper-zoom.</sub></p>

<table>
  <tr>
    <td width="50%"><img src="readme/08-shutters.jpg" alt="Four-panel shutter transition"><br><b>Shutters.</b> Like a four-panel post, but it moves.</td>
    <td width="50%"><img src="readme/09-hyperzoom.jpg" alt="Hyper-zoom transition with colour split"><br><b>Hyper-zoom.</b> Radial blur with a chromatic split.</td>
  </tr>
  <tr>
    <td><img src="readme/11-gallery.jpg" alt="Sideways gallery of artwork"><br><b>Mood board. Literally.</b> A sideways gallery with holographic tilt.</td>
    <td><img src="readme/12-bento.jpg" alt="Bento grid of stats and quotes"><br><b>Everything at a glance.</b> A bento grid that springs into place.</td>
  </tr>
  <tr>
    <td><img src="readme/13-rain.jpg" alt="Rain scene with an umbrella and a sad face"><br><b>Rain resistance.</b> Your pointer is an umbrella. Try cheering me up.</td>
    <td><img src="readme/14-finale.jpg" alt="Finale with a follow button"><br><b>One more thing.</b> It's me. Come say hi.</td>
  </tr>
</table>

<br>

## Also on phones

<p align="center">
  <img src="readme/m1.jpg" width="24%" alt="Phone: title screen">
  <img src="readme/m2.jpg" width="24%" alt="Phone: exploded layers stacked vertically">
  <img src="readme/m3.jpg" width="24%" alt="Phone: Bottled Storm world">
  <img src="readme/m4.jpg" width="24%" alt="Phone: the fleet">
</p>

<p align="center"><sub>On phones the layers stack up instead of fanning out sideways.</sub></p>

<br>

## Under the hood

About 1,400 lines of plain HTML, CSS and JavaScript. No framework, no libraries, no build step.

| Part | How it works |
|---|---|
| **Fly-through title** | A canvas mask with the letters cut out, scaled up as you scroll until you're inside the painting |
| **The painting** | The landscape was painted in code, then split into six depth layers and stacked in CSS 3D |
| **Living details** | Rain, ripples, birds, pollen, butterflies and the tear are drawn live on two canvases |
| **World transitions** | One WebGL fragment shader with three transitions and a ripple that follows your pointer |
| **The chip** | Circuit traces drawn on canvas, numbers counting up with the scroll |
| **The fleet** | Parallax canvas skyline, a cut-out ship and particle exhaust |
| **Umbrella** | A rain simulation where drops bounce off wherever you point |
| **Auto quality** | Watches the frame rate and lowers resolution if your device is struggling |

## Run it yourself

Double-click `index.html`, or serve the folder:

```bash
python -m http.server
```

## Credits

Art, renders and chaos directed by **[Sad Albert](https://x.com/SadAlbert10)**. The paintings and renders were made with code and AI tools, and the site was built with Claude Code.

Not affiliated with any company named here, or with happiness.

<sub>© 2026 Sad Albert. All rights reserved. The code and art are shared to look at, not licensed for reuse.</sub>
