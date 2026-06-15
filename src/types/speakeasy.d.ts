declare module "speakeasy" {
  export function generateSecret(options?: {
    name?: string;
    length?: number;
    issuer?: string;
  }): {
    base32: string;
    otpauth_url?: string;
    hex?: string;
    ascii?: string;
  };

  export function totp(options: {
    secret: string;
    encoding?: "base32" | "hex" | "ascii";
  }): string;

  export namespace totp {
    function verify(options: {
      secret: string;
      token: string;
      encoding?: "base32" | "hex" | "ascii";
      window?: number;
    }): boolean;
  }
}
