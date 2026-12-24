# John Pino’s portfolio

Next.js prerenders the homepage from published Contentful entries. Visitors can read the profile and download the resume without calling OpenAI. Choosing a recruiter, engineer or client view or submitting a question starts one streaming OpenAI Responses request. **Back to overview** restores the original profile locally.

## Local setup

Use Node.js 22.11 or later and npm. Create a local `.env.local` with the server variables below. Set the Contentful credentials before the production build so the professional profile appears in the initial HTML.

| Variable | Purpose |
| --- | --- |
| `CONTENTFUL_SPACE_ID` | Space containing the profile |
| `CONTENTFUL_ACCESS_TOKEN` | Content Delivery API read token |
| `CONTENTFUL_ENVIRONMENT` | Environment ID, defaults to `master` |
| `CONTENTFUL_WEBHOOK_SECRET` | 64-character signing secret shared with Contentful |
| `OPENAI_API_KEY` | Server key for personalization |
| `OPENAI_LAYOUT_MODEL` | Responses model supporting strict structured output, defaults to `gpt-5.4-mini` |

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use `npm test` for the offline test suite and `npm run lint` for ESLint. Run `npm run build` followed by `npm start` to check the production site. The build fetches Geist from Google Fonts and the public catalog from Contentful.

## Publishing and caching

The Content Delivery API supplies `ragItem` entries whose `status` and `sensitivity` are both `public`. Their content type name is retained for compatibility with the existing space. The homepage and generation endpoint share an hourly Next.js data cache.

Configure Contentful to send signed `POST /api/webhooks/contentful` requests for entry publish, unpublish and delete events, including linked code samples. Send the entry ID as `sys.id` or `id`. A valid change expires the catalog tag and invalidates the homepage for the next request. The route verifies the signature against the raw body and request path.

## Personalization

Send exactly one field to `POST /api/generate-layout`.

```json
{ "audience": "engineer" }
```

```json
{ "prompt": "What experience does John have with React?" }
```

Supported audiences are `recruiter`, `engineer` and `nonTechnical`. Prompts contain 1–800 characters after trimming. A successful response streams a JSON array of [resolved UI blocks](docs/GENERATIVE_BLOCKS.md). An empty array indicates insufficient published evidence or an unrelated question. The UI keeps the previous view on empty responses, interruptions and failures.

| Status | Meaning |
| --- | --- |
| 400 | Invalid JSON or request shape |
| 429 | Five valid requests per IP per ten minutes, tracked per server process. `Retry-After` gives the wait in seconds |
| 503 | Catalog or generation unavailable before streaming starts |

## Deployment

`render.yaml` defines the build, start command and environment settings. Configure secrets in Render. The application uses Contentful directly and requires only OpenAI for model access. The migration leaves the previous remote vector index available for rollback.

Server logs report the model, finish reason, milliseconds to the first resolved block, total time, token usage and estimated cost in USD. The estimate uses standard GPT-5.4 mini rates of $0.75 per million input tokens, $0.075 per million cached input tokens and $4.50 per million output tokens. For other model IDs the estimate is `null`. Review [OpenAI pricing](https://openai.com/api/pricing/) when changing models or rates.
