import type { ConnectorProvider } from "@app/types/data_source";

export interface ConnectorMetadata {
  description: string;
  guideLink: string | null;
}

export const CONNECTOR_METADATA = {
  confluence: {
    description:
      "Grant tailored access to your organization's Confluence shared spaces.",
    guideLink: "https://uday.prossimatech.com/docs/confluence-connection",
  },
  notion: {
    description:
      "Authorize granular access to your company's Notion workspace, by top-level pages.",
    guideLink: "https://uday.prossimatech.com/docs/notion-connection",
  },
  google_drive: {
    description:
      "Authorize granular access to your company's Google Drive, by drives and folders. Supported files include GDocs, GSlides, and .txt files. Email us for .pdf indexing.",
    guideLink: "https://uday.prossimatech.com/docs/google-drive-connection",
  },
  slack: {
    description:
      "Authorize granular access to your Slack workspace on a channel-by-channel basis.",
    guideLink: "https://uday.prossimatech.com/docs/slack-connection",
  },
  github: {
    description:
      "Authorize access to your company's GitHub on a repository-by-repository basis. Uday can access Issues, Discussions, and Pull Request threads. Code indexing can be controlled on-demand.",
    guideLink: "https://uday.prossimatech.com/docs/github-connection",
  },
  intercom: {
    description:
      "Authorize granular access to your Intercom workspace. Access your Conversations at the Team level and Help Center Articles at the main Collection level.",
    guideLink: "https://uday.prossimatech.com/docs/intercom-connection",
  },
  microsoft: {
    description:
      "Authorize Uday to access a Microsoft account and index shared documents stored in SharePoint, OneDrive, and Office365.",
    guideLink: "https://uday.prossimatech.com/docs/microsoft-connection",
  },
  webcrawler: {
    description: "Crawl a website.",
    guideLink: "https://uday.prossimatech.com/docs/website-connection",
  },
  snowflake: {
    description: "Query a Snowflake database.",
    guideLink: "https://uday.prossimatech.com/docs/snowflake-connection",
  },
  zendesk: {
    description:
      "Authorize access to Zendesk for indexing tickets from your support center and articles from your help center.",
    guideLink: "https://uday.prossimatech.com/docs/zendesk-connection",
  },
  bigquery: {
    description: "Query a BigQuery database.",
    guideLink: "https://uday.prossimatech.com/docs/bigquery",
  },
  salesforce: {
    description:
      "Authorize access to your Salesforce organization, in order to query your Salesforce data from Uday.",
    guideLink: "https://uday.prossimatech.com/docs/salesforce",
  },
  gong: {
    description: "Authorize access to Gong for indexing call transcripts.",
    guideLink: "https://uday.prossimatech.com/docs/gong-connection",
  },
} satisfies Partial<Record<ConnectorProvider, ConnectorMetadata>>;

const METADATA_BY_PROVIDER: Partial<
  Record<ConnectorProvider, ConnectorMetadata>
> = CONNECTOR_METADATA;

export function getConnectorMetadata(
  provider: ConnectorProvider
): ConnectorMetadata | undefined {
  return METADATA_BY_PROVIDER[provider];
}
