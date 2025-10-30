import { useCallback, useEffect, useState } from 'react'
import { RunnerGame } from './game/RunnerGame'
import { idosClient } from './idos/idosClient'
import { useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'

function App() {
  const wallet = useWallet();
  const [idosReady, setIdosReady] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<string | null>(null);

  useEffect(() => {
    const apiKey = import.meta.env.VITE_IDOS_API_KEY as string | undefined;
    const env = (import.meta.env.VITE_IDOS_ENV as 'production' | 'staging' | 'development') || 'development';
    idosClient
      .init({ apiKey: apiKey || 'unset', environment: env })
      .then(() => setIdosReady(true))
      .catch(() => setIdosReady(false));
  }, []);

  const handleGameOver = useCallback(async (score: number) => {
    setLastScore(score);
    setSubmitResult(null);
  }, []);

  const handleSubmitScore = useCallback(async () => {
    const scoreToSubmit = lastScore ?? currentScore;
    if (scoreToSubmit == null || !idosReady) return;
    setIsSubmitting(true);
    try {
      await idosClient.authenticate();
      await idosClient.submitScore(scoreToSubmit);
      setSubmitResult('Score submitted to iDos successfully');
    } catch (e) {
      setSubmitResult('Failed to submit score');
    } finally {
      setIsSubmitting(false);
    }
  }, [lastScore, currentScore, idosReady]);

  const handleMintReward = useCallback(async () => {
    const scoreForReward = lastScore ?? currentScore;
    if (!idosReady || scoreForReward == null) return;
    setIsSubmitting(true);
    try {
      await idosClient.authenticate();
      await idosClient.mintReward('idos-game-rewards', { score: scoreForReward, timestamp: Date.now() });
      setSubmitResult('Reward mint requested');
    } catch (e) {
      setSubmitResult('Failed to mint reward');
    } finally {
      setIsSubmitting(false);
    }
  }, [idosReady, lastScore, currentScore]);

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-4xl px-4 py-6">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">iDos Runner • Solana</h1>
          <WalletMultiButton className="!bg-indigo-600 !hover:bg-indigo-500 !text-white !rounded-md !px-3 !py-2 !text-sm" />
        </header>

        <main className="mt-6 grid gap-6 md:grid-cols-2">
          <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="mb-3 text-sm font-medium text-slate-300">Game</h2>
            <RunnerGame onGameOver={handleGameOver} onScore={setCurrentScore} />
          </section>

          <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="mb-3 text-sm font-medium text-slate-300">Web3 + iDos</h2>
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-slate-400">Wallet</div>
                <div className="mt-1 truncate text-slate-200">{wallet.publicKey?.toBase58() || 'Not connected'}</div>
              </div>
              <div>
                <div className="text-slate-400">Last Score</div>
                <div className="mt-1 text-slate-200">{lastScore ?? '-'}</div>
              </div>
              <div>
                <div className="text-slate-400">Current Score</div>
                <div className="mt-1 text-slate-200">{currentScore}</div>
              </div>
              <div className="flex gap-2">
                <button
                  disabled={!idosReady || isSubmitting}
                  onClick={handleSubmitScore}
                  className="px-3 py-1.5 rounded-md bg-emerald-600 disabled:opacity-50 hover:bg-emerald-500"
                >
                  Submit Score
                </button>
                <button
                  disabled={!idosReady || (lastScore == null && currentScore === 0) || isSubmitting}
                  onClick={handleMintReward}
                  className="px-3 py-1.5 rounded-md bg-amber-600 disabled:opacity-50 hover:bg-amber-500"
                >
                  Mint Reward
                </button>
                <button
                  disabled={currentScore === 0}
                  onClick={() => setLastScore(currentScore)}
                  className="px-3 py-1.5 rounded-md bg-slate-700 hover:bg-slate-600"
                >
                  End Run
                </button>
              </div>
              {submitResult && <div className="text-slate-300">{submitResult}</div>}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

export default App
