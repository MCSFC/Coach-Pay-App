
'use client';
import { useState } from 'react';

export default function Home() {
  const [coaches, setCoaches] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [name, setName] = useState('');
  const [rate, setRate] = useState('');
  const [teams, setTeams] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);

  const saveCoach = () => {
    if (!name || !rate) return;
    const coach = {
      name,
      rate: parseFloat(rate),
      teams: teams.split(',').map(t => t.trim().toLowerCase())
    };

    if (editingIndex !== null) {
      const updated = [...coaches];
      updated[editingIndex] = coach;
      setCoaches(updated);
      setEditingIndex(null);
    } else {
      setCoaches([...coaches, coach]);
    }

    setName('');
    setRate('');
    setTeams('');
  };

  const editCoach = (i) => {
    const c = coaches[i];
    setName(c.name);
    setRate(c.rate);
    setTeams(c.teams.join(', '));
    setEditingIndex(i);
  };

  const deleteCoach = (i) => {
    const name = coaches[i].name;
    setCoaches(coaches.filter((_, idx) => idx !== i));
    setSessions(sessions.filter(s => s.coach !== name));
  };

  const handleICSUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const events = text.split("BEGIN:VEVENT").slice(1);
      const imported = [];

      events.forEach(evt => {
        const summary = evt.match(/SUMMARY:(.*)/)?.[1]?.toLowerCase();
        const start = evt.match(/DTSTART:(\d{8}T\d{6})/)?.[1];
        const end = evt.match(/DTEND:(\d{8}T\d{6})/)?.[1];

        if (!summary || !start || !end) return;

        const teamMatch = summary.match(/mcsfc panthers \d{4} (boys|girls)/);
        if (!teamMatch) return;

        const team = teamMatch[0];
        const type = summary.includes("vs") ? "Game" : "Practice";

        const parse = (s) => new Date(
          s.substring(0,4),
          s.substring(4,6)-1,
          s.substring(6,8),
          s.substring(9,11),
          s.substring(11,13)
        );

        const hours = (parse(end) - parse(start)) / (1000*60*60);

        const coach = coaches.find(c => c.teams.includes(team));
        if (coach) {
          imported.push({
            coach: coach.name,
            team,
            date: parse(start).toISOString().split('T')[0],
            type,
            hours: hours.toFixed(2),
            approved: false
          });
        }
      });

      setSessions([...sessions, ...imported]);
    };

    reader.readAsText(file);
  };

  const approve = (i) => {
    const updated = [...sessions];
    updated[i].approved = true;
    setSessions(updated);
  };

  const calcPay = (coachName) => {
    const coach = coaches.find(c => c.name === coachName);
    const total = sessions.filter(s => s.coach === coachName && s.approved)
      .reduce((sum, s) => sum + parseFloat(s.hours), 0);
    return (coach?.rate || 0) * total;
  };

  return (
    <div style={{padding:20, fontFamily:'Arial'}}>
      <h2>Add / Edit Coach</h2>
      <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
      <input placeholder="Rate" value={rate} onChange={e=>setRate(e.target.value)} />
      <input placeholder="Teams" value={teams} onChange={e=>setTeams(e.target.value)} />
      <button onClick={saveCoach}>{editingIndex !== null ? 'Update' : 'Add'}</button>

      <h3>Coaches</h3>
      {coaches.map((c,i)=>(
        <div key={i}>
          {c.name} (${c.rate}) - {c.teams.join(', ')}
          <button onClick={()=>editCoach(i)}>Edit</button>
          <button onClick={()=>deleteCoach(i)}>Delete</button>
        </div>
      ))}

      <h2>Upload .ics</h2>
      <input type="file" accept=".ics" onChange={handleICSUpload} />

      <h2>Approve Sessions</h2>
      {sessions.map((s,i)=>(
        <div key={i}>
          {s.coach} | {s.team} | {s.date} | {s.hours} hrs
          {!s.approved && <button onClick={()=>approve(i)}>Approve</button>}
        </div>
      ))}

      <h2>Payroll</h2>
      {coaches.map((c,i)=>(
        <div key={i}>
          {c.name}: ${calcPay(c.name).toFixed(2)}
        </div>
      ))}
    </div>
  );
}
