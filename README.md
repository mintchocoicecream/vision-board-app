# Vision Board

A web-based visual editor for creating personalized vision boards. Combine photos, typography, and decorative shapes on a customizable canvas, then export the finished board as an image or prepare it for social sharing.

## Features

### Customizable Canvas

- Choose from preset canvas sizes for common mobile, tablet, desktop, and print formats:
  - iPhone portrait — 390 × 844 (9:19.5)
  - Galaxy portrait — 360 × 800 (9:20)
  - Tablet — 768 × 1024 (3:4)
  - Laptop — 1280 × 720 (16:9)
  - Full HD desktop — 1920 × 1080
  - A4 portrait — 794 × 1123
  - A4 landscape — 1123 × 794
- Set a custom canvas background color with the color picker.
- Toggle layout guide lines on or off. The guide layout adapts to portrait and landscape canvases.
- Zoom in and out to work comfortably with different canvas sizes.

### Photo Editing

- Add multiple images to the canvas at once.
- Replace an image after adding it.
- Crop an image by dragging a rectangular selection.
- Create a cutout sticker by drawing a freeform lasso around the area to keep. The cutout is rendered with a white outline and a subtle shadow.

### Text Editing

- Add editable text elements to the canvas.
- Choose from a font library grouped into Korean, English, and display styles.
- Preview font samples before selecting a typeface.
- Adjust font size and text color.
- Apply bold, italic, and underline formatting.
- Set a text-box background color or apply a separate highlight color behind the text.
- Remove the text background or highlight independently.

### Shapes and Decorations

- Add a variety of decorative shapes:
  - Horizontal rectangle
  - Vertical rectangle
  - Ellipse
  - Thought bubble
  - Speech bubble
  - Heart
  - Star
  - Clover
- Choose a shape fill color, outline color, and outline width when adding a shape.
- Adjust shape opacity.

### Shared Element Controls

- Move elements by dragging them on the canvas.
- Resize selected elements using the canvas handles.
- Rotate selected elements. Two-pointer gestures can also be used for pinch-and-rotate interaction on supported touch devices.
- Copy and paste the selected element with `Ctrl/Cmd + C` and `Ctrl/Cmd + V`.
- Bring an element to the front or send it to the back.
- Delete selected elements.

### Export and Sharing

- Export the canvas as a PNG image.
- Open a sharing preview before publishing.
- Upload the generated preview image to Supabase Storage.
- Store share metadata in Supabase Database and generate a share URL.
- Copy the generated URL or use the available device/browser sharing options.

> **Current sharing limitation:** The current source uploads the final PNG preview and board metadata, but it does not save the full editable canvas state (`items` is currently stored as an empty array). It also generates a `/board/:id` URL without implementing a page that fetches and displays that shared board. A public shared-board viewer still needs to be added before generated links can display the saved board to visitors.

## Tech Stack

- **Frontend:** React 19, TypeScript
- **Build tool:** Vite
- **Styling:** Tailwind CSS 4
- **State management:** Zustand
- **Backend services:** Supabase (Database and Storage)
- **Image export:** `html-to-image`
- **Icons:** `lucide-react`
- **Fonts:** Google Fonts

## Getting Started

### Prerequisites

- Node.js and npm
- A Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/mintchocoicecream/vision-board-app.git
cd vision-board-app
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Use your project's Supabase URL and anon/publishable key. Do not put a Supabase service-role key in a client-side environment variable.

### 4. Configure Supabase

The share workflow expects a Storage bucket named `vision-boards` and a table named `public.vision_boards`.

Create the table in the Supabase SQL Editor:

```sql
create table if not exists public.vision_boards (
  id uuid primary key,
  canvas_preset_id text,
  canvas_width integer not null,
  canvas_height integer not null,
  bg_color text not null,
  items jsonb not null default '[]'::jsonb,
  preview_image_url text not null,
  created_at timestamptz not null default now()
);

alter table public.vision_boards enable row level security;

create policy "Allow anonymous share inserts"
on public.vision_boards
for insert
to anon
with check (true);

-- The client uses insert(...).select(...).single() to receive the new row.
create policy "Allow anonymous share insert response"
on public.vision_boards
for select
to anon
using (true);
```

Create a **public** Storage bucket named `vision-boards`. You can do this in **Supabase Dashboard → Storage → New bucket**, or run:

```sql
insert into storage.buckets (id, name, public)
values ('vision-boards', 'vision-boards', true)
on conflict (id) do update set public = true;
```

Allow anonymous uploads to that bucket:

```sql
create policy "Allow anonymous vision board preview uploads"
on storage.objects
for insert
to anon
with check (bucket_id = 'vision-boards');
```

The bucket is public so its uploaded preview images can be served through their public URLs. These example policies are permissive and are intended only to explain the current unauthenticated share flow. Review and tighten your Row Level Security and Storage policies before using the app in production; consider adding abuse protection and upload limits.

### 5. Start the development server

```bash
npm run dev
```

Vite will print the local development URL in the terminal.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Run the TypeScript project build and create a production bundle. |
| `npm run lint` | Run ESLint. |
| `npm run preview` | Preview the production build locally. |

## Project Structure

```text
src/
├── assets/                 # Static assets
├── components/
│   ├── Canvas/             # Canvas item and shape rendering
│   ├── Modals/             # Image crop/sticker and sharing dialogs
│   ├── Toolbar/            # Main and floating editing toolbars
│   └── common/             # Shared visual components, including SVG shapes
├── constants/              # Canvas presets and font definitions
├── lib/                    # Supabase client initialization
├── services/               # Supabase share and preview upload logic
├── store/                  # Zustand board editor state
├── types/                  # TypeScript board and canvas types
├── App.tsx                 # Main canvas editor and interaction logic
├── index.css               # Global styles
└── main.tsx                # React application entry point
```

## Implementation Notes

- Board elements are represented by the `BoardItem` type. Supported item types are `image`, `text`, and `shape`.
- The Zustand store manages the current canvas, selected element, copied element, and editing operations in client-side state.
- Image files are read in the browser and added to the current board. They are not uploaded individually during editing; the share workflow uploads the rendered PNG preview.
- The canvas guide overlay is excluded from PNG export so it can be used for composition without appearing in the final image.
- Google Fonts are loaded from Google Fonts, so an internet connection is required to retrieve the selected typefaces. Fallback font families are defined for cases where a web font is unavailable.
- `vercel.json` includes a rewrite to `index.html` for single-page-app hosting. This rewrite does not replace the missing shared-board viewer mentioned above.

## Roadmap Ideas

- Add local or cloud-based save/load for the full editable board state.
- Implement a public `/board/:id` page that retrieves and displays a shared board preview.
- Add user authentication and per-user board management.
- Add richer text controls such as alignment, letter spacing, and line-height adjustment.
