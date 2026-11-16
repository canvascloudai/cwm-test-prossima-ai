import { FRONT_DB_SSL } from "@app/lib/api/database";
import config from "@app/lib/production_checks/config";
import { Sequelize } from "sequelize";

// Shared Sequelize options for the production_checks pools. SSL is env-gated
// via `FRONT_DB_SSL` (default = encrypt, no CA verify = sslmode=require, for
// Amazon RDS; `DB_SSL=disable` omits the ssl key for local Docker dev).
const POOL_OPTIONS = {
  logging: false as const,
  dialectOptions: { ssl: FRONT_DB_SSL },
};

// Connectors in the h1-pentest workspace, which is a test we don't want to alert on.
export const IGNORED_CONNECTOR_IDS = [55901, 55902];

// Variables to hold the singleton instances.
let connectorsReplicaDbInstance: Sequelize | null = null;
let connectorsPrimaryDbInstance: Sequelize | null = null;
let coreReplicaDbInstance: Sequelize | null = null;
let corePrimaryDbInstance: Sequelize | null = null;
let frontReplicaDbInstance: Sequelize | null = null;

export function getConnectorsReplicaDbConnection() {
  if (!connectorsReplicaDbInstance) {
    connectorsReplicaDbInstance = new Sequelize(
      config.getConnectorsDatabaseReadReplicaUri(),
      POOL_OPTIONS
    );
  }

  return connectorsReplicaDbInstance;
}

export function getCoreReplicaDbConnection() {
  if (!coreReplicaDbInstance) {
    coreReplicaDbInstance = new Sequelize(
      config.getCoreDatabaseReadReplicaUri(),
      POOL_OPTIONS
    );
  }

  return coreReplicaDbInstance;
}

export function getFrontReplicaDbConnection() {
  if (!frontReplicaDbInstance) {
    frontReplicaDbInstance = new Sequelize(
      config.getFrontDatabaseReadReplicaUri(),
      POOL_OPTIONS
    );
  }

  return frontReplicaDbInstance;
}

export function getConnectorsPrimaryDbConnection() {
  if (!connectorsPrimaryDbInstance) {
    connectorsPrimaryDbInstance = new Sequelize(
      config.getConnectorsDatabasePrimaryUri(),
      POOL_OPTIONS
    );
  }

  return connectorsPrimaryDbInstance;
}

export function getCorePrimaryDbConnection() {
  if (!corePrimaryDbInstance) {
    corePrimaryDbInstance = new Sequelize(
      config.getCoreDatabasePrimaryUri(),
      POOL_OPTIONS
    );
  }

  return corePrimaryDbInstance;
}
