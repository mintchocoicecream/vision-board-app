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
- Upload the original full-resolution PNG and a 1200 × 630 social-preview JPEG to Supabase Storage.
- Store the image URLs and canvas metadata in Supabase Database.
- Generate a public `/board/:id` URL that opens a page displaying the saved board image.
- Add Open Graph and X card metadata on the server-rendered share page so link previews can show the board image.
- Share the link to X. The link preview uses the social-preview image.
- Share an image-and-link feed message to KakaoTalk with the Kakao JavaScript SDK.
- Share the image to a device's native share sheet for Instagram Stories, then add the copied URL with Instagram's Link sticker.
- Download the original PNG or copy the public share URL.

> **Sharing behavior:** Shared links are public to anyone who has the URL. The shared page displays the final PNG image; it does not restore the editable canvas elements. X displays the image through its link card metadata. KakaoTalk receives an image-based feed message and a link. A browser cannot automatically publish an Instagram Story or insert its Link sticker; on supported mobile browsers the image is passed to the native share sheet, and the user adds the copied URL as a Link sticker in Instagram.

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

- Node.js 22.18 or later and npm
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
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
VITE_KAKAO_JS_KEY=YOUR_KAKAO_JAVASCRIPT_KEY
```

Use your project's Supabase URL and anon/publishable key. Do not put a Supabase service-role key in a client-side environment variable. `VITE_KAKAO_JS_KEY` is optional for KakaoTalk sharing; create an app in [Kakao Developers](https://developers.kakao.com/), copy its JavaScript key, and register the production website domain under the app's JavaScript SDK domain settings.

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
  social_preview_image_url text,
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

For an existing database, run [`supabase/share-links-migration.sql`](supabase/share-links-migration.sql) in the Supabase SQL Editor to add the social-preview column and public read policy. The bucket is public so its uploaded preview images can be served through their public URLs. These example policies are permissive and are intended only to explain the unauthenticated share flow. Review and tighten your Row Level Security and Storage policies before using the app in production; consider adding abuse protection and upload limits.

### 5. Deploy the share page

The `/board/:id` route uses the Vercel Function in `api/board-share.ts` to return the image page with per-board Open Graph and X card metadata. This is important because social crawlers usually need the metadata in the initial HTML response. The `vercel.json` rewrite routes `/board/:id` requests to that function before the SPA fallback. Deploy the project to Vercel and make sure the Supabase environment variables are set for the Production environment as well as Preview if you use preview deployments.

KakaoTalk sharing additionally requires the Kakao JavaScript key and the deployed site domain registered in the Kakao Developers app. The SDK sends an image-based feed message linking to the shared board.

Instagram Stories sharing from a web app is intentionally assisted rather than automatic: the mobile share sheet can hand the image to Instagram, but the user must add the copied share URL using Instagram's Link sticker. Direct Instagram Story handoff requires a native iOS/Android app integration.

### 6. Start the development server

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
│   ├── Modals/             # Image crop/sticker and share dialogs
│   ├── Toolbar/            # Main and floating editing toolbars
│   ├── SharedBoardPage.tsx # Client-side shared-board viewer (Vite dev fallback)
│   └── common/             # Shared visual components, including SVG shapes
├── constants/              # Canvas presets and font definitions
├── lib/                    # Supabase client initialization
├── services/               # Supabase share, upload, and read logic
├── store/                  # Zustand board editor state
├── types/                  # Board, canvas, and Kakao SDK types
├── App.tsx                 # Main canvas editor and interaction logic
├── index.css               # Global styles
└── main.tsx                # Editor/shared-viewer entry point
api/
└── board-share.ts           # Vercel server-rendered share page and OG metadata
supabase/
└── share-links-migration.sql # Existing database migration for social previews
```

## Implementation Notes

- Board elements are represented by the `BoardItem` type. Supported item types are `image`, `text`, and `shape`.
- The Zustand store manages the current canvas, selected element, copied element, and editing operations in client-side state.
- Image files are read in the browser and added to the current board. They are not uploaded individually during editing; the share workflow uploads the rendered PNG preview.
- The canvas guide overlay is excluded from PNG export so it can be used for composition without appearing in the final image.
- Google Fonts are loaded from Google Fonts, so an internet connection is required to retrieve the selected typefaces. Fallback font families are defined for cases where a web font is unavailable.
- On Vercel, `api/board-share.ts` reads the public share record with the Supabase anon key and returns dynamic Open Graph and X card metadata before the share page HTML. The original board image is shown in the page; the separate wide social JPEG is used for link previews to avoid cropping a portrait board.
- In local Vite development, `main.tsx` renders `SharedBoardPage` for `/board/:id` and reads the share record directly from Supabase. A link generated on `localhost` is only reachable on that same development machine; generate share links from the deployed public domain. Social crawler previews require the deployed Vercel function.
- `items` remains an empty array in the shared database record because sharing stores the flattened final image, not an editable project file.

## Roadmap Ideas

- Add cloud save/load and restoration for the full editable board state.
- Add native iOS/Android integration for one-tap Instagram Story handoff.
- Add user authentication and per-user board management.
- Add richer text controls such as alignment, letter spacing, and line-height adjustment.
