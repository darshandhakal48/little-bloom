# A Little Bloom

A Little Bloom is a single-page, interactive 3D botanical gift experience built with Next.js, React Three Fiber, Three.js, and GSAP.

## Language

**Bouquet**:
The 3D floral arrangement (blush garden rose, ivory ranunculus, soft pink tulip, sage eucalyptus, folded ivory wrapping paper, and champagne-blush satin bow) presented on the studio stage.
_Avoid_: Model, flower pack, scene mesh

**Opening Invitation**:
The initial quiet editorial overlay inviting the recipient to begin the reveal before the camera and bouquet animate.
_Avoid_: Splash screen, welcome modal, intro popup

**Cinematic Reveal**:
The deterministic GSAP-driven camera, lighting, and bouquet-bloom sequence (`entering` -> `playing` -> `settling`) that transitions into interactive exploration.
_Avoid_: Intro video, autoplay loop

**Interactive Exploration**:
The post-reveal `interactive` phase where the recipient can orbit, zoom, switch camera presets, inspect details, or replay the reveal.
_Avoid_: Free-cam mode, sandbox

**Editorial Overlay**:
The timed poetic captions and sender attribution layered gently over the 3D canvas during and after the reveal.
_Avoid_: Subtitle bar, HUD banner

**Sender Credit**:
The subtle bottom-right attribution (`Delivered with a little love by ...`) displayed once the bouquet settles.
_Avoid_: Watermark, footer badge

**Quality Tier**:
The adaptive rendering profile (`high`, `balanced`, `low`) selected from device capability, pixel ratio, and frame timing to keep WebGL smooth.
_Avoid_: Graphics preset, performance mode
