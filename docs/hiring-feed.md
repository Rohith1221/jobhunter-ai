# Feature: LinkedIn Hiring Feed & Recruiter Intelligence

Implement a new **LinkedIn Hiring Feed** module in JobHunter AI.

## Objective

Discover hiring announcements from LinkedIn and other publicly accessible sources, extract important job and recruiter information using the existing Groq LLM integration, match opportunities against my profile, and display relevant hiring posts in a separate tab.

This module must work alongside the existing job-source ingestion system without breaking existing functionality.

## 1. Hiring Post Discovery & Ingestion

Support these input methods:

- LinkedIn hiring post URLs submitted manually.
- User-provided LinkedIn post text or content.
- LinkedIn job/search alerts and notifications through supported ingestion methods.
- Publicly indexed hiring announcements discovered through web search.
- Other authorized public data sources.

Important:
- Do not scrape LinkedIn's authenticated feed.
- Do not automate logged-in LinkedIn browsing.
- Do not use LinkedIn session cookies or unauthorized scraping APIs.
- Respect source terms, access restrictions and rate limits.
- If a URL cannot be accessed, allow the user to paste the post content manually.

## 2. AI-Powered Information Extraction

Use the existing Groq LLM integration.

Extract the following structured information from every hiring post:

- Company name
- Job title
- Job description
- Required experience
- Required technical skills
- Location
- Work mode (Remote / Hybrid / WFO)
- Salary, if mentioned
- Application URL
- HR / Talent Acquisition name
- HR / TA email, if explicitly available
- Recruiter LinkedIn profile URL, if available
- Original post URL
- Post publication date
- Hiring urgency, if mentioned

Return structured JSON using a validated schema.

Do not invent missing information. Use null for unavailable fields.

Preserve the original post content and extraction source for verification.

## 3. Candidate Profile Matching

Use my existing candidate profile and resume information.

Prioritize:

- Backend Engineer / Software Engineer
- SDE-1 / SDE-2
- Node.js, JavaScript, TypeScript
- Python and FastAPI
- REST APIs and Microservices
- MySQL, PostgreSQL, MongoDB, Redis
- Kafka and distributed systems
- AI Infrastructure and LLM applications

Experience preference: 2–5 years.

Location preference: India and remote opportunities.

Calculate a match score based on:
- Technical skill match
- Experience compatibility
- Role relevance
- Location compatibility
- Seniority compatibility

Show a score from 0–100 with a short explanation.

Make matching configurable using the existing profile/settings system. Do not hardcode candidate details throughout the application.

## 4. Separate UI Tab: LinkedIn Hiring Feed

Add a dedicated navigation item called **Hiring Feed**.

Display hiring posts in a clean, searchable, filterable interface.

Each post card should display:

- Company and job title
- Location and work mode
- Experience requirements
- Match percentage
- Important skills
- Post publication date
- Application link
- Recruiter contact details, when available

Actions:
- View Original LinkedIn Post
- Apply Now
- View Job Details
- Save Post
- Mark as Applied
- Dismiss Post

Filters:
- Match percentage
- Experience
- Location
- Remote / Hybrid / WFO
- Technical skills
- Company
- Saved / Applied status

Provide separate views for:
- All Posts
- Best Matches
- Saved
- Applied

## 5. Recruiter Intelligence

Create a recruiter contact section.

Extract and store:
- Recruiter name
- Designation
- Company
- Publicly available work email
- LinkedIn profile URL
- Associated hiring post
- Source of contact information
- Verification status

Never fabricate email addresses.

Clearly distinguish:
- Email explicitly mentioned in the post
- Email discovered from a public company source
- Unverified contact information

Allow copying recruiter details and opening their public LinkedIn profile.

## 6. Database & Backend

Inspect the existing architecture before implementation.

Create or extend the necessary database models for:

- HiringPost
- RecruiterContact
- HiringPostSource
- HiringPostMatch

Requirements:
- Prevent duplicate posts using canonical URLs and content hashes.
- Support repeated ingestion without duplicate records.
- Track source and extraction timestamps.
- Store original content.
- Track extraction status and failures.
- Support pagination and filtering.
- Handle missing fields gracefully.

Reuse existing database models wherever appropriate.

## 7. Background Processing

Implement ingestion and extraction through the existing background-job architecture, if available.

Requirements:
- Avoid blocking API requests during LLM extraction.
- Retry transient failures.
- Prevent duplicate processing.
- Log extraction errors.
- Respect source rate limits.
- Support scheduled discovery where authorized.
- Make ingestion idempotent.

## 8. Integration with Existing JobHunter Features

- Reuse the existing Groq client.
- Reuse existing candidate profile and matching logic where possible.
- Reuse existing authentication and authorization.
- Reuse existing UI components and design system.
- Keep hiring posts separate from traditional job listings while allowing both to appear in a unified search if supported.
- Ensure the existing Greenhouse, Lever and other job-source integrations remain unaffected.

## 9. Development Process

Before coding:

1. Inspect the existing repository structure.
2. Understand the current database schema.
3. Identify existing LLM, ingestion, scheduling and matching services.
4. Identify existing UI navigation and reusable components.
5. Prepare a short implementation plan based on the actual codebase.

Then implement incrementally:

Phase A: Database schema and migrations.

Phase B: Hiring post ingestion APIs and source management.

Phase C: Groq-based structured extraction.

Phase D: Candidate profile matching.

Phase E: Hiring Feed UI and filters.

Phase F: Recruiter Intelligence.

Phase G: Background processing, retries and deduplication.

Phase H: Testing, error handling and documentation.

## 10. Testing & Acceptance Criteria

Verify:

- Manual LinkedIn URL submission works.
- Pasted post content can be processed.
- Public hiring announcements can be ingested through supported sources.
- Groq returns valid structured extraction.
- Missing recruiter information remains null.
- Match scores are generated correctly.
- Duplicate posts are not created.
- Filters and pagination work.
- Saving and application status updates work.
- Original source links are preserved.
- Existing job-source integrations continue working.
- API validation and error handling are implemented.
- Tests cover the major workflows.

## Important Engineering Instructions

- Do not redesign the existing application.
- Do not introduce unnecessary dependencies.
- Do not duplicate existing services.
- Do not hardcode API keys or credentials.
- Use environment variables for configuration.
- Follow existing coding conventions.
- Keep implementation modular and maintainable.
- Prefer reusing existing infrastructure over introducing new infrastructure.
- Keep Groq token consumption low through concise prompts and structured outputs.
- Do not claim LinkedIn feed automation works unless an authorized integration actually supports it.

At completion, provide:
1. Architecture changes.
2. Database changes.
3. API endpoints added.
4. UI components added.
5. Environment variables required.
6. Tests executed and their results.
7. Any remaining limitations.

Implement this as a production-quality extension of the existing JobHunter AI application.

