import type { Authenticator } from "@app/lib/auth";
import { UdayAppSecretModel } from "@app/lib/models/uday_app_secret";

export class UdayAppSecretFactory {
  // Writes the model directly so tests control the raw encrypted `hash`.
  static async create(
    auth: Authenticator,
    opts: {
      name: string;
      hash: string;
    }
  ): Promise<UdayAppSecretModel> {
    return UdayAppSecretModel.create({
      workspaceId: auth.getNonNullableWorkspace().id,
      userId: auth.getNonNullableUser().id,
      name: opts.name,
      hash: opts.hash,
    });
  }
}
