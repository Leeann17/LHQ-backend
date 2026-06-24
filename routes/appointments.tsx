import { useEffect, useState } from "react";

interface Doctor {
  id: number;
  full_name: string;
  specialization: string;
}

export default function Appointments() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patient, setPatient] = useState("");
  const [hospital, setHospital] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  useEffect(() => {
    fetch("http://localhost:5000/doctors")
      .then((res) => res.json())
      .then((data) => setDoctors(data))
      .catch((err) => console.error(err));
  }, []);

  const createAppointment = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/appointments",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            patient,
            hospital,
            doctor_id: doctorId,
            date,
            time,
          }),
        }
      );

      const data = await response.json();

      alert("Appointment booked successfully");

      console.log(data);

      setPatient("");
      setHospital("");
      setDoctorId("");
      setDate("");
      setTime("");
    } catch (error) {
      console.error(error);
      alert("Failed to book appointment");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Appointments</h1>

      <div>
        <label>Patient Name</label>
        <br />
        <input
          value={patient}
          onChange={(e) => setPatient(e.target.value)}
        />
      </div>

      <br />

      <div>
        <label>Hospital</label>
        <br />
        <input
          value={hospital}
          onChange={(e) => setHospital(e.target.value)}
        />
      </div>

      <br />

      <div>
        <label>Doctor</label>
        <br />
        <select
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
        >
          <option value="">Select Doctor</option>

          {doctors.map((doctor) => (
            <option
              key={doctor.id}
              value={doctor.id}
            >
              {doctor.full_name} - {doctor.specialization}
            </option>
          ))}
        </select>
      </div>

      <br />

      <div>
        <label>Date</label>
        <br />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <br />

      <div>
        <label>Time</label>
        <br />
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </div>

      <br />

      <button onClick={createAppointment}>
        Book Appointment
      </button>
    </div>
  );
}