// iDos Games SDK integration layer
// This file abstracts SDK usage so the rest of the app stays decoupled.

type IdosUser = {
  id: string;
  address: string;
  displayName?: string;
};

type InitOptions = {
  apiKey: string;
  environment?: 'production' | 'staging' | 'development';
};

class IdosClient {
  private initialized = false;
  private sdk: any | null = null;

  async init(_options: InitOptions) {
    if (this.initialized) return;
    // Dynamic import to avoid bundling issues if SDK not present during CI
    try {
      // Replace with actual SDK import when available
      // const mod = await import('@idosgames/sdk');
      // this.sdk = new mod.Idos({ apiKey: options.apiKey, env: options.environment });
      // Temporary no-op fallback if SDK isn't installed in the environment
      this.sdk = {
        authenticate: async () => ({ id: 'mock-user', address: 'WalletNotLinked' } as IdosUser),
        submitScore: async (_: { score: number }) => ({ ok: true }),
        mintReward: async (_: { collection: string; metadata: Record<string, unknown> }) => ({ ok: true }),
      };
      this.initialized = true;
    } catch (e) {
      console.warn('iDos SDK not available, running in fallback mode.');
      this.sdk = {
        authenticate: async () => ({ id: 'mock-user', address: 'WalletNotLinked' } as IdosUser),
        submitScore: async () => ({ ok: true }),
        mintReward: async () => ({ ok: true }),
      };
      this.initialized = true;
    }
  }

  async authenticate(): Promise<IdosUser> {
    if (!this.initialized) throw new Error('iDos not initialized');
    const user = await this.sdk.authenticate();
    return user as IdosUser;
  }

  async submitScore(score: number) {
    if (!this.initialized) throw new Error('iDos not initialized');
    return this.sdk.submitScore({ score });
  }

  async mintReward(collection: string, metadata: Record<string, unknown>) {
    if (!this.initialized) throw new Error('iDos not initialized');
    return this.sdk.mintReward({ collection, metadata });
  }
}

export const idosClient = new IdosClient();


