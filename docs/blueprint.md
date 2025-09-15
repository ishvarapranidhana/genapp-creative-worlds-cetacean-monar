# **App Name**: World Weaver

## Core Features:

- Level Configuration: Define parameters for each of the five levels in the cluster hierarchy, such as number of clusters, proximity rules, and object types.
- Object Type Selection: Choose from circles (initially), squares, triangles, SVGs, local images, API-based images, and LLM-based images for objects within clusters.
- Real-time 3D Rendering: Display a live, interactive 3D view of the generated world, updating as parameters change in the configuration panel. Supports ambient light and uniform object intensity.
- Configuration Panel: Provide a semitransparent, collapsable panel for configuring all parameters. Use React components for UI elements. This panel must expose a field for API key for any InkeXObject with the label 'apiKey'.
- Image Generation: For LLM-based images, generate image content using a generative AI tool based on a prompt that the user configures, which is passed to an image model to be rendered inside a circle, square, triangle.
- World Freezing and Saving: Allow users to 'freeze' the current world configuration and save the descriptor to the backend, which enables a user to be presented with something derived from an underlying and persisting configuration. Also provides the 'llmPrompt' from a source folder to control which configuration objects that make calls to a llm to generate image to work.
- Generative Evolution: When the user modifies the initial parameters, uses the 'model' of a LLMBasedImage element to determine when, if, and how an image in a generated world needs to change. Includes apiRequest keywords when necessary.

## Style Guidelines:

- Primary color: HSL(210, 70%, 50%) / Hex #3F99F0 – a vibrant blue to evoke a sense of digital creation and expansive possibility.
- Background color: HSL(210, 20%, 95%) / Hex #F0F4F8 – a light, desaturated blue that provides a subtle backdrop, ensuring the focus remains on the generated content.
- Accent color: HSL(180, 80%, 40%) / Hex #26BFB3 – a bright, contrasting teal-green to highlight interactive elements and draw attention to important functions.
- Body and headline font: 'Inter' – A sans-serif font for clear UI and comfortable readability.
- The configuration panel will appear as a semi-transparent modal above the 3D canvas, and be collapsable by clicking a border on the dialog.
- Use minimalist icons to represent object types and configuration options, ensuring clarity and a modern aesthetic.
- Implement subtle transitions when parameters change, providing visual feedback as the 3D world updates in real-time. Small animations on configuration panel open/close.