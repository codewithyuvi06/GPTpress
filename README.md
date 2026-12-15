# GPTpress

**Turn your ChatGPT conversations into beautifully formatted PDF documents.**

GPTpress is a web application that retrieves publicly shared ChatGPT conversations and converts them into downloadable PDF documents.

It is designed to preserve conversation structure and readability, including headings, paragraphs, lists, code blocks, tables, and rich-text formatting.

## Features

- Convert publicly shared ChatGPT conversations into PDFs.
- Extract user and assistant messages.
- Preserve headings, paragraphs, nested lists, and tables.
- Render code blocks with language labels.
- Preserve bold, italic, inline code, and hyperlinks.
- Support long conversations.
- Generate A4 PDF documents.
- Embed local fonts for improved text rendering.
- Use HTML and CSS for flexible document layout and pagination.

## Technology Stack

### Frontend and Application
- Next.js 15
- React 18
- TypeScript
- Tailwind CSS

### Conversation Retrieval
- Playwright
- Playwright Core
- Chromium

### PDF Generation
- Puppeteer Core
- @sparticuz/chromium
- HTML
- CSS

### Additional Libraries
- Lucide React
- clsx
- tailwind-merge

## How It Works

1. The user submits a publicly shared ChatGPT conversation URL.
2. GPTpress validates the URL.
3. Playwright retrieves and extracts the rendered conversation.
4. The extracted content is converted into structured conversation data.
5. Puppeteer renders the structured content into an HTML document.
6. Chromium generates the final PDF.
7. GPTpress returns the generated PDF for download.

## Getting Started

### Prerequisites

- Node.js
- npm
- Google Chrome (for local PDF generation)

### Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate into the project:

```bash
cd gptpress
```

Install dependencies:

```bash
npm install
```

### Environment Configuration

Create a `.env.local` file if your application requires environment variables.

Use the project's actual configuration and environment variable names. Never commit secret values.

### Run Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |

## PDF Generation Architecture

GPTpress uses a browser-based PDF generation architecture.

**Conversation retrieval:** Playwright extracts conversation content from shared ChatGPT pages.

**Document rendering:** Structured conversation data is converted into HTML.

**PDF generation:** Puppeteer Core launches Chromium and renders the HTML document as an A4 PDF.

For local development, the application uses the locally installed Google Chrome browser.

For Vercel deployment, it uses the Chromium binary supplied by `@sparticuz/chromium`.

## Project Structure

```text
gptpress/
│
├── app/
│   └── api/
│       ├── conversations/
│       │   └── read/
│       └── pdf/
│           └── generate/
│
├── lib/
│   ├── services/
│   │   ├── chat-retrieval.ts
│   │   └── html-pdf-generator.ts
│   │
│   ├── types/
│   └── validators/
│
├── public/
│   └── fonts/
│
├── package.json
├── package-lock.json
├── next.config.js
├── tsconfig.json
└── README.md
```

*The structure above is a high-level overview; adjust it to match the actual repository.*

## Deployment

GPTpress is designed to support deployment on Vercel.

The production PDF generator uses:

- `puppeteer-core`
- `@sparticuz/chromium`
- Next.js Node.js runtime

The PDF generation API uses the Node.js runtime rather than the Edge runtime.

Before deployment, verify:

- Production build succeeds.
- Chromium is included in the serverless function output.
- Font files are available at runtime.
- PDF generation works in the deployed environment.
- Function execution and memory limits are sufficient for the conversation size.

## Limitations

- GPTpress requires a publicly accessible ChatGPT shared conversation.
- It can only extract content exposed by the shared page.
- Very large documents may still encounter serverless execution or memory limits.
- PDF output depends on the structure and content successfully retrieved.

## Development Status

The PDF engine has been migrated from React-PDF to Puppeteer with HTML/CSS rendering.

Local testing has successfully covered short, medium, and large conversations.

Production deployment compatibility still requires verification.

## License

Add your chosen license before distributing this project.
