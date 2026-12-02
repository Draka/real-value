import { defineEnvVars } from '@sveltejs/kit/env';

// Environment variables, read when the app starts and imported from $app/env/private
export const variables = defineEnvVars({
	COINGECKO_API_KEY: {
		description: 'CoinGecko Pro API key (Analyst plan or higher)',
		schema: (v) => {
			if (!v) throw new Error('COINGECKO_API_KEY is missing: copy .env.example to .env and set it');
			return v;
		}
	},
	JUPITER_API_KEY: {
		description: 'Optional Jupiter API key (https://developers.jup.ag/portal), sent as x-api-key',
		schema: (v) => v || undefined
	},
	SOLANA_RPC_URL: {
		description: 'Solana mainnet RPC (e.g. https://mainnet.helius-rpc.com/?api-key=…). The public one works for development',
		schema: (v) => v || 'https://api.mainnet-beta.solana.com'
	}
});
