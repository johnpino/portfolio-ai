# Portfolio blocks

The homepage and the personalization API use the same resolver. The model can order references and write introductions and explanations. The server supplies the professional records shown in cards, timelines, project links and code samples.

## From selections to React

The AI SDK wraps the model’s selections in an `elements` array for strict structured output. For example, a model could select the following blocks using IDs from the current catalog.

```json
{
  "elements": [
    { "type": "headline", "text": "Frontend engineering" },
    { "type": "skills-grid", "entryIds": ["skill-id"] },
    { "type": "career-timeline", "entryIds": ["experience-id"] }
  ]
}
```

Each reference uses a Contentful `sys.id`. The server drops unknown, duplicate and mismatched references within each selection, skips empty blocks and streams validated `{ id, type, props }` objects in a JSON array. The React client renders complete blocks as they arrive and saves the result after successful completion.

| Selection | Public source | Rendered content |
| --- | --- | --- |
| `headline` | Generated `text` | Short introduction |
| `simple-text-block` | Generated `title` and `text` | Explanation grounded in the catalog |
| `quick-resume` | `bio` | First selected biography |
| `skills-grid` | `skill` | Names, dates, descriptions and stack tags when available |
| `career-timeline` | `experience` | Roles, employers, dates and summaries |
| `education` | `education` | Academic timeline |
| `certification` | `certification` | Certification timeline |
| `case-studies-list` | `project` | Titles, descriptions, technologies and links |
| `code-insight` | `code` | Published `codeSample` linked through `codeSamples` |

## Catalog rules

Only published `ragItem` entries with public status and sensitivity qualify. Each needs a type and title. The resolver reads `orgRole`, `orgName`, `timeFrom` and `timeTo` directly. Use ISO calendar dates such as `2024-03-01`. Missing skill levels and employers are omitted.

The default overview shows a summary, up to six skills by descending priority, work history by most recent start date, education, certifications and published projects. Sections with no matching records are omitted. A project with a slug matching a local detail page links there. Other projects can use an HTTPS URL in `links`. Existing local project pages also work independently by URL.

To extend the selection format, update the strict selection schema, catalog mapping, prompt and block resolver together. Exercise both the overview and streamed result in the tests.
