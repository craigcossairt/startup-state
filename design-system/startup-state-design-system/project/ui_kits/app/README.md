# App UI Kit — Startup State resource app

A pixel-faithful interactive recreation of an in-product Startup State experience: an entrepreneur's "journey dashboard" where they progress through the six business-building stages from the brand guide.

| Component | What it is |
|---|---|
| `Sidebar.jsx` | Left rail with logo, user, primary nav |
| `JourneyTracker.jsx` | Top progress strip showing the 6-stage pathway |
| `StepCardGrid.jsx` | The six brand-color step cards (interactive — click to focus) |
| `ResourcePanel.jsx` | Right-rail recommended resources for current step |
| `TaskList.jsx` | In-step checklist with completion state |
| `Composer.jsx` | "Tell us about your idea" prompt input + chip suggestions |

`index.html` composes everything into a working dashboard. The user can click through steps, mark tasks complete, and submit the composer.
