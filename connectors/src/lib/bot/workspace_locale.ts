import { dataSourceConfigFromConnector } from "@connectors/lib/api/data_source_config";
import { getUdayAPI } from "@connectors/lib/api/uday_api";
import { getBotI18n } from "@connectors/lib/bot/i18n";
import logger from "@connectors/logger/logger";
import type { ConnectorResource } from "@connectors/resources/connector_resource";
import { cacheWithRedisResult } from "@connectors/types";
import type { SupportedLocale } from "@connectors/types/locale";
import { DEFAULT_LOCALE, isSupportedLocale } from "@connectors/types/locale";
import type { I18n } from "@lingui/core";
import type { APIError, GetMemberLocaleResponseType } from "@uday-tt/client";

/**
 * @cc [owner:Nils-Fedrigo,label:product] workspace-locale-resolution
 * MUST return `DEFAULT_LOCALE` when `udayLocales` is `null`. Otherwise it MUST return the locale
 * set in the Uday workspace settings (`workspaceLocale`) if it is a `SUPPORTED_LOCALES` entry, and
 * `DEFAULT_LOCALE` otherwise. The locales of individual users
 * (in Uday or in the chat platform) MUST NOT be used.
 */
export function resolveWorkspaceLocale(
  udayLocales: GetMemberLocaleResponseType | null
): SupportedLocale {
  if (!udayLocales) {
    return DEFAULT_LOCALE;
  }
  return isSupportedLocale(udayLocales.workspaceLocale)
    ? udayLocales.workspaceLocale
    : DEFAULT_LOCALE;
}

async function getUdayLocales(connector: ConnectorResource) {
  return getUdayAPI(dataSourceConfigFromConnector(connector)).getMemberLocale(
    {}
  );
}

// Bounds Uday -> bot locale propagation to 10 min while avoiding a front call per bot message.
const getUdayLocalesMemoized = cacheWithRedisResult<
  GetMemberLocaleResponseType,
  APIError,
  Parameters<typeof getUdayLocales>
>(getUdayLocales, (connector) => `bot-workspace-locale-${connector.id}`, {
  ttlMs: 10 * 60 * 1000,
});

/**
 * Returns the `I18n` to write bot text in: the locale set in the Uday workspace settings.
 */
export async function getBotI18nForWorkspace(
  connector: ConnectorResource
): Promise<I18n> {
  const udayLocalesRes = await getUdayLocalesMemoized(connector);
  if (udayLocalesRes.isErr()) {
    logger.warn(
      { connectorId: connector.id, error: udayLocalesRes.error },
      "Failed to get the Uday workspace locale, writing in the default locale"
    );
  }

  return getBotI18n(
    resolveWorkspaceLocale(udayLocalesRes.isOk() ? udayLocalesRes.value : null)
  );
}
