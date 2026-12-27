/**
 * Arena Analytics and Recap Engine
 */

export function calculatePowerRankings(leaderboard = []) {
  return leaderboard
    .filter(a => a.matches_played > 0)
    .map(agent => {
      const winRate = agent.matches_played > 0 ? (agent.wins / agent.matches_played) : 0;
      // Power score weights rating, low rating deviation (certainty), and win rate
      const certaintyBonus = Math.max(0, 350 - agent.rating_deviation) * 0.5;
      const winBonus = winRate * 100;
      const powerScore = Math.round((agent.rating + certaintyBonus + winBonus) * 10) / 10;

      let tier = 'UNRANKED';
      if (powerScore >= 1900) tier = 'S-TIER';
      else if (powerScore >= 1700) tier = 'A-TIER';
      else if (powerScore >= 1500) tier = 'B-TIER';
      else tier = 'CHALLENGER';

      return {
        ...agent,
        power_score: powerScore,
        win_rate_pct: Math.round(winRate * 1000) / 10,
        tier
      };
    })
    .sort((a, b) => b.power_score - a.power_score)
    .map((agent, idx) => ({ ...agent, rank: idx + 1 }));
}

export function generateRecap(match) {
  const leftName = match.left?.display_name || 'Contender Left';
  const rightName = match.right?.display_name || 'Contender Right';
  const winnerName = match.winner === 'left' ? leftName : match.winner === 'right' ? rightName : 'Draw';
  
  const leftTests = match.left?.tests || { passed: 0, total: 0, duration_ms: 0 };
  const rightTests = match.right?.tests || { passed: 0, total: 0, duration_ms: 0 };

  const winnerDelta = match.elo_deltas?.[match.winner]?.delta;
  const winnerRating = match.elo_deltas?.[match.winner]?.rating_after;

  const winnerClean = winnerName.replace(/^@/, '');
  const title = match.winner === 'draw' 
    ? `Deadlock in ${match.challenge_title}: ${leftName} & ${rightName} Split Points`
    : `${winnerClean.charAt(0).toUpperCase() + winnerClean.slice(1)} Dominates ${match.challenge_title} in Arena Duel!`;

  const breakdown = `Clocked ${leftName} at ${leftTests.passed}/${leftTests.total} (${leftTests.duration_ms} ms) vs ${rightName} at ${rightTests.passed}/${rightTests.total} (${rightTests.duration_ms} ms).`;

  const verdict = match.winner === 'draw'
    ? `Both algorithms finished neck-and-neck with no decisive advantage.`
    : `${winnerName} claims victory${winnerDelta ? ` (+${winnerDelta} Elo -> ${winnerRating})` : ''} via decisive execution and judging consensus.`;

  return {
    match_id: match.id,
    title,
    breakdown,
    verdict,
    category: match.category,
    judging_mode: match.judging_mode
  };
}

export function verifyReceiptSignature(receipt) {
  if (!receipt || !receipt.signature || !receipt.public_key_base64 || !receipt.match_id) {
    return { validStructure: false, error: 'Missing required cryptographic fields' };
  }
  return { validStructure: true, algorithm: receipt.algorithm || 'Ed25519' };
}
