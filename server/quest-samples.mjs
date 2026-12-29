const samples = {
  'prototype-demo': {
    title: 'Ten minutes to demo',
    situation: 'Your prototype stops working on the main screen ten minutes before the first group arrives. One laptop still runs it, and you have a recording from rehearsal. How will you give everyone an honest look at the prototype and gather feedback?',
    bestIndex: 1,
    dialogue: [
      'I’ll tell everyone this is our rehearsal recording, then ask them to watch for anything confusing.',
      'I’ll check the main screen while the recording plays. If I get it working, the next group can try the live demo.',
      'That works for me. I’ll watch for where I’d get stuck and write down one suggestion.',
    ],
    actions: [
      {
        action: 'Use the ten minutes to troubleshoot the main screen',
        effect: 'countdown',
        consequence: 'The ten minutes run out during troubleshooting. The first group arrives before a demo is ready.',
        explanation: 'A working screen would give everyone a live demo, but the fix has no guaranteed finish time. Sharing the recording first protects the schedule.',
      },
      {
        action: 'Show the recording and put one teammate on the fix',
        effect: 'task-complete',
        consequence: 'The first group sees the demo on time and leaves feedback while your teammate troubleshoots.',
        explanation: 'The recording gets everyone started and keeps the repair moving. Label it clearly so visitors know what they are seeing.',
      },
      {
        action: 'Run small-group demos from the working laptop',
        effect: 'queue-builds',
        consequence: 'A few students try the prototype live. A queue forms as each group waits for the laptop.',
        explanation: 'Hands-on feedback gives you detail, but one laptop limits participation. A shared recording gives every group a fair first look.',
      },
      {
        action: 'Start with slides and take questions about the design',
        effect: 'visitor-leaves',
        consequence: 'The discussion starts on time, but a visitor leaves before seeing how the prototype works.',
        explanation: 'Slides invite design questions. A recording gives visitors a clearer view of how the prototype behaves.',
      },
    ],
  },
  'coding-workshop': {
    title: 'The lab goes offline',
    situation: 'Half the computers lose their connection just before a beginner coding workshop. The first exercise and its starter files are available offline on the working machines. You have twenty students, ten working computers, and an hour booked in the lab. How will you get everyone coding?',
    bestIndex: 2,
    dialogue: [
      'Let’s put two people at each working machine. Ask one person to type and the other to talk through the approach, then switch halfway.',
      'I’ll open the offline starter exercise on the working computers and check in with each pair after five minutes.',
      'I can work with my neighbor. Could you show us what the first working result should look like?',
    ],
    actions: [
      {
        action: 'Wait for the lab assistant to restore every connection',
        effect: 'countdown',
        consequence: 'The lab assistant finds the fault, but participants lose the first part of their booked practice time.',
        explanation: 'Restoring every machine gives each student a workstation. The unresolved timeline reduces the time beginners have to write code.',
      },
      {
        action: 'Teach the concepts on the whiteboard until the lab recovers',
        effect: 'visitor-leaves',
        consequence: 'The explanation starts on time. A student who came for hands-on practice leaves without opening the exercise.',
        explanation: 'The whiteboard works for theory. Pairing at working machines gives the group an immediate way to apply it.',
      },
      {
        action: 'Pair students on working computers and use the offline exercise',
        effect: 'task-complete',
        consequence: 'Every pair runs the starter exercise offline. Students swap roles so both get time at the keyboard.',
        explanation: 'Pairs share limited equipment without waiting for the connection. Switching roles protects each student’s practice time.',
      },
      {
        action: 'Rotate individual students through the working stations',
        effect: 'queue-builds',
        consequence: 'The first students get individual practice. The rest wait in line, and later turns become shorter.',
        explanation: 'Individual stations give some students better focus. Pairing distributes the limited lab time more evenly.',
      },
    ],
  },
  'cultural-showcase': {
    title: 'The opening cue is missing',
    situation: 'Backstage before a packed cultural showcase, the opener’s backing track won’t play. A poetry group later in the program has agreed it can perform early with one working microphone. The sound lead can check the track while the showcase begins. How will you protect the opening and keep performers informed?',
    bestIndex: 0,
    dialogue: [
      'I’ll confirm the poetry group is ready, then tell the audience what’s opening the show.',
      'I’ll check the backup copy with the sound lead and update the original opener before we call their next cue.',
      'We can go first. Please give us one microphone check and a clear signal from the wing.',
    ],
    actions: [
      {
        action: 'Confirm the poetry group can open and have sound check the track',
        effect: 'task-complete',
        consequence: 'The poetry group gets its cue and opens on time while the sound lead checks the backing track.',
        explanation: 'An agreed swap protects the opening and keeps the original act in the loop. Confirm the cue and microphone before sending the poets on.',
      },
      {
        action: 'Hold the opening while the sound lead repairs the track',
        effect: 'countdown',
        consequence: 'The scheduled opening passes while sound is still testing. Performers and the audience wait for an update.',
        explanation: 'Waiting preserves the planned order. The ready poetry group can open while the repair continues.',
      },
      {
        action: 'Use a volunteer Q&A to fill time while sound investigates',
        effect: 'visitor-leaves',
        consequence: 'The Q&A fills the silence, but an audience member leaves before the first performance.',
        explanation: 'A Q&A buys time. It can disappoint people who came for the performances when a programmed act is already ready to go.',
      },
      {
        action: 'Recheck the sound for every act before anyone goes on',
        effect: 'queue-builds',
        consequence: 'Performers line up at the sound station. The opening slips while the crew checks equipment that was already working.',
        explanation: 'A full recheck reduces uncertainty later. A targeted track test and a quick microphone check for the opener keep backstage moving.',
      },
    ],
  },
};

export function sampleQuestScenario({ organization, role, eventId }) {
  const scenario = samples[eventId];
  return { ...scenario, situation: `You're practicing as ${role} at ${organization}. ${scenario.situation}` };
}
