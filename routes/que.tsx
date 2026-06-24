import { useEffect, useState } from "react";

interface Appointment {
  id: number;
  patient: string;
  hospital: string;
  date: string;
  time: string;
  queue_position: number;
  queue_status: string;
  status: string;
}

export default function Queue() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const loadQueue = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/appointments"
      );

      const data = await response.json();

      setAppointments(data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  return (
    <div style={{ padding: "20px" }}>
      <h1>Patient Queue</h1>

      <table>
        <thead>
          <tr>
            <th>Queue #</th>
            <th>Patient</th>
            <th>Hospital</th>
            <th>Date</th>
            <th>Time</th>
            <th>Status</th>
            <th>Queue Status</th>
          </tr>
        </thead>

        <tbody>
          {appointments.map((appointment) => (
            <tr key={appointment.id}>
              <td>{appointment.queue_position}</td>
              <td>{appointment.patient}</td>
              <td>{appointment.hospital}</td>
              <td>{appointment.date}</td>
              <td>{appointment.time}</td>
              <td>{appointment.status}</td>
              <td>{appointment.queue_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}