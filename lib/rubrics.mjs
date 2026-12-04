/* What a clip is rated on, per sport. One list for the server (AI rating) and the page (scorecard, radar).
   Skills: [key, label, what to look for, radar axis]. The axes are the five on every player page:
   ATT attacking, CRE creativity, DEF defending, TAC tactical, TEC technical. Skills are about what a
   scout judges (technique, decisions, end product), not running speed or distance.
   Actions: [key, label] events the AI counts in the sampled frames for the scout notes. */
export const AXES = [['ATT', 'Attacking'], ['CRE', 'Creativity'], ['DEF', 'Defending'], ['TAC', 'Tactical'], ['TEC', 'Technical']];

export const RUBRICS = {
  soccer: [
    ['shooting', 'Shooting and finishing', 'technique, body shape, placement and outcome of shots', 'ATT'],
    ['dribbling', 'Dribbling and 1v1', 'close control while carrying the ball, beating a defender', 'ATT'],
    ['passing', 'Passing and chance creation', 'choice, weight and accuracy of passes, passes that break lines or create chances', 'CRE'],
    ['firsttouch', 'First touch and ball control', 'control when receiving, setting up the next action, use of both feet', 'TEC'],
    ['defending', 'Defending and duels', 'tackling, interceptions, pressing the ball, winning duels', 'DEF'],
    ['positioning', 'Positioning and decisions', 'scanning, finding space, body orientation, choosing the right option', 'TAC'],
  ],
  basketball: [
    ['shooting', 'Shooting', 'form, balance, release and outcome of shots', 'ATT'],
    ['finishing', 'Finishing at the rim', 'layups and finishes through contact', 'ATT'],
    ['passing', 'Passing and playmaking', 'vision, timing and accuracy of passes, creating shots for others', 'CRE'],
    ['dribbling', 'Ball handling', 'dribble control, changes of hand, protecting the ball', 'TEC'],
    ['defending', 'Defense and rebounding', 'stance, contesting shots, steals, blocks and boxing out', 'DEF'],
    ['iq', 'Basketball IQ', 'spacing, reads in the pick and roll, help defence, shot selection', 'TAC'],
  ],
  hockey: [
    ['shooting', 'Shooting', 'release, technique and outcome of shots', 'ATT'],
    ['passing', 'Passing and playmaking', 'accuracy, timing and creativity of passes', 'CRE'],
    ['puckhandling', 'Puck handling', 'stickhandling, protection and dekes', 'TEC'],
    ['skating', 'Skating technique', 'edge work, balance and posture with the puck', 'TEC'],
    ['defending', 'Defensive play', 'gap control, stick checks, battles and blocked shots', 'DEF'],
    ['movement', 'Positioning and reads', 'position without the puck, support and reading play', 'TAC'],
  ],
  tennis: [
    ['serve', 'Serve', 'toss, motion and placement', 'ATT'],
    ['net', 'Net play', 'volleys, overheads and approach', 'ATT'],
    ['variety', 'Variety and touch', 'slice, drop shots, angles and changes of pace', 'CRE'],
    ['forehand', 'Forehand', 'preparation, contact point and follow-through', 'TEC'],
    ['backhand', 'Backhand', 'preparation, contact point and follow-through', 'TEC'],
    ['movement', 'Defence and court position', 'split step, recovery position and balance when defending', 'DEF'],
    ['selection', 'Shot selection', 'choosing and building points', 'TAC'],
  ],
  volleyball: [
    ['attacking', 'Attacking', 'approach, jump timing, contact and shot choice', 'ATT'],
    ['serving', 'Serving', 'toss, contact and placement', 'ATT'],
    ['setting', 'Setting', 'hand position, location and decisions', 'CRE'],
    ['reception', 'Passing and reception', 'platform, control and accuracy', 'TEC'],
    ['blocking', 'Blocking and defence', 'timing at the net and digging', 'DEF'],
    ['reading', 'Reading the game', 'ready position, anticipation and positioning between plays', 'TAC'],
  ],
};

export const ACTIONS = {
  soccer: [['shots', 'Shots'], ['passes', 'Passes'], ['dribbles', 'Dribbles'], ['duels', 'Tackles and duels'], ['interceptions', 'Interceptions']],
  basketball: [['shots', 'Jump shots'], ['finishes', 'Drives and layups'], ['passes', 'Passes'], ['rebounds', 'Rebounds'], ['stops', 'Steals and blocks']],
  hockey: [['shots', 'Shots'], ['passes', 'Passes'], ['battles', 'Puck battles'], ['takeaways', 'Takeaways'], ['blocks', 'Blocked shots']],
  tennis: [['serves', 'Serves'], ['forehands', 'Forehands'], ['backhands', 'Backhands'], ['volleys', 'Volleys'], ['smashes', 'Overheads']],
  volleyball: [['serves', 'Serves'], ['receptions', 'Receptions'], ['sets', 'Sets'], ['attacks', 'Attacks'], ['blocks', 'Blocks']],
};
