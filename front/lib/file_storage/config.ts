import { EnvironmentConfig } from "@app/types/shared/utils/config";

const config = {
  // Key file path. Unset means Application Default Credentials, Workload Identity on GKE.
  getServiceAccount: (): string | undefined => {
    return EnvironmentConfig.getOptionalEnvVariable("SERVICE_ACCOUNT");
  },
  getGcsPublicUploadBucket: (): string => {
    return EnvironmentConfig.getEnvVariable("UDAY_UPLOAD_BUCKET");
  },
  getGcsPrivateUploadsBucket: (): string => {
    return EnvironmentConfig.getEnvVariable("UDAY_PRIVATE_UPLOADS_BUCKET");
  },
  getGcsUpsertQueueBucket: (): string => {
    return EnvironmentConfig.getEnvVariable("UDAY_UPSERT_QUEUE_BUCKET");
  },
  getGcsTmpWorkloadsBucket: (): string => {
    return EnvironmentConfig.getEnvVariable("UDAY_TMP_WORKLOADS_BUCKET");
  },
  getUdayDataSourcesBucket: (): string => {
    return EnvironmentConfig.getEnvVariable("UDAY_DATA_SOURCES_BUCKET");
  },
  getWebhookRequestsBucket: (): string => {
    return EnvironmentConfig.getEnvVariable("UDAY_WEBHOOK_REQUESTS_BUCKET");
  },
  getLLMTracesBucket: (): string => {
    return EnvironmentConfig.getEnvVariable("UDAY_LLM_TRACES_BUCKET");
  },
  getPokeUserConfigBucket: (): string => {
    return EnvironmentConfig.getEnvVariable("UDAY_POKE_USER_CONFIG_BUCKET");
  },
  getUdayTablesBucket: (): string => {
    // TODO: we need to make sure this is set on front-reloc deployments
    return EnvironmentConfig.getEnvVariable("UDAY_TABLES_BUCKET");
  },
};

export default config;
