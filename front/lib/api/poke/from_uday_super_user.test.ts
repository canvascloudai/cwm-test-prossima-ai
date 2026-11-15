import { Authenticator } from "@app/lib/auth";
import { describe, expect, it } from "vitest";

describe("Authenticator.fromUdaySuperUser", () => {
  it("sets isUdaySuperUser without a provisioned Uday user", async () => {
    const auth = await Authenticator.fromUdaySuperUser({
      pokePrincipal: { email: "seb@prossimatech.com", name: "Seb" },
    });

    expect(auth.isUdaySuperUser()).toBe(true);
    expect(auth.user()).toBeNull();
    expect(auth.getPokePrincipal()).toEqual({
      email: "seb@prossimatech.com",
      name: "Seb",
    });
    expect(auth.toPokeUserJSON()).toMatchObject({
      email: "seb@prossimatech.com",
      firstName: "Seb",
      fullName: "Seb",
    });
  });

  it("preserves poke identity when re-scoping", async () => {
    const auth = await Authenticator.fromUdaySuperUser({
      pokePrincipal: { email: "seb@prossimatech.com", name: null },
    });
    const scoped = await Authenticator.fromUdaySuperUser({
      pokePrincipal: auth.getPokePrincipal(),
    });

    expect(scoped.isUdaySuperUser()).toBe(true);
    expect(scoped.getPokePrincipal().email).toBe("seb@prossimatech.com");
  });
});
