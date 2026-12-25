import { searchDavidGame } from './davidBot.js'

self.onmessage = async ({ data }) => {
  const { game, side, config, reportProgress } = data
  try {
    const result = await searchDavidGame(game, side, config, {
      onProgress: reportProgress ? (progress) => self.postMessage({ kind: 'progress', ...progress }) : undefined,
    })
    self.postMessage({ kind: 'result', action: result.action })
  } catch (error) {
    self.postMessage({ kind: 'error', error: error.message })
  }
}
