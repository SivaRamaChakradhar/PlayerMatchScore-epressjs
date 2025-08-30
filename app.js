const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const app = express()
app.use(express.json())
const dbPath = path.join(__dirname, 'cricketMatchDetails.db')
let db = null
const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server is running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`Error: ${e.Message}`)
    process.exit(1)
  }
}
initializeDBAndServer()

//API-1 GET all players from player table
app.get('/players/', async (request, response) => {
  const getPlayerDetailsQuery = `SELECT * FROM player_details`
  const getPlayerDetails = await db.all(getPlayerDetailsQuery)
  response.send(
    getPlayerDetails.map(eachPlayer => ({
      playerId: eachPlayer.player_id,
      playerName: eachPlayer.player_name,
    })),
  )
})

//API-2 GET a player by id
app.get('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const getPlayerQuery = `SELECT * FROM player_details WHERE player_id = ${playerId};`
  const getPlayer = await db.get(getPlayerQuery)
  response.send({
    playerId: getPlayer.player_id,
    playerName: getPlayer.player_name,
  })
})

//API-3 UPDATE a player
app.put('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const {playerName} = request.body
  const updateQuery = `
    UPDATE
      player_details
    SET
      player_name = '${playerName}'
    WHERE 
      player_id = ${playerId}
    ;
  `
  await db.run(updateQuery)
  response.send('Player Details Updated')
})

//API-4 GET match_details
app.get('/matches/:matchId/', async (request, response) => {
  const {matchId} = request.params
  const getMatchDetailsQuery = `SELECT * FROM match_details WHERE match_id = ${matchId};`
  const getMatchDetails = await db.get(getMatchDetailsQuery)
  response.send({
    matchId: Number(matchId),
    match: getMatchDetails.match,
    year: getMatchDetails.year,
  })
})
//API-5 GET player matches
app.get('/players/:playerId/matches', async (request, response) => {
  const {playerId} = request.params
  const getMatchesQuery = `
    SELECT
      match_details.match_id AS matchId,
      match_details.match AS match,
      match_details.year AS year
    FROM
      player_match_score
        INNER JOIN
      match_details ON player_match_score.match_id = match_details.match_id
    WHERE 
      player_match_score.player_id = ${playerId};
  `
  const getMatches = await db.all(getMatchesQuery)
  response.send(getMatches)
})

//API-6 GET players of a specific matches
app.get('/matches/:matchId/players', async (request, response) => {
  const {matchId} = request.params
  const query = `
    SELECT 
      player_details.player_id AS playerId,
      player_details.player_name AS playerName
    FROM
      player_details
      INNER JOIN
      player_match_score
      ON player_details.player_id = player_match_score.player_id
    WHERE
      player_match_score.match_id = ${matchId};
  `
  const getPlayers = await db.all(query)
  response.send(getPlayers)
})

//API-7 GET playerScores
app.get('/players/:playerId/playerScores', async (request, response) => {
  const {playerId} = request.params
  const query = `
    SELECT
      p.player_id AS playerId,
      p.player_name AS playerName,
      sum(m.score) AS totalScore,
      sum(m.fours) AS totalFours,
      sum(m.sixes) AS totalSixes
    FROM
      player_details p 
      INNER JOIN
      player_match_score m
      ON p.player_id = m.player_id
    WHERE
      m.player_id = ${playerId}
    GROUP BY p.player_id
  `
  const stats = await db.get(query)
  response.send(stats)
})
module.exports = app
