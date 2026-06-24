import { useEffect, useState } from "react";

interface Patient {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  gender: string;
  age: number;
}

export default function Patients() {
  const [patients, setPatients] = useState<Patient[]>([]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");

  const loadPatients = async () => {
    const response = await fetch("http://localhost:5000/patients");
    const data = await response.json();
    setPatients(data);
  };

  useEffect(() => {
    loadPatients();
  }, []);

  const addPatient = async () => {
    try {
      await fetch("http://localhost:5000/patients", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          email,
          gender,
          age: Number(age),
        }),
      });

      setFullName("");
      setPhone("");
      setEmail("");
      setGender("");
      setAge("");

      loadPatients();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Patient Management</h1>

      <div>
        <input
          placeholder="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />

        <input
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          placeholder="Gender"
          value={gender}
          onChange={(e) => setGender(e.target.value)}
        />

        <input
          type="number"
          placeholder="Age"
          value={age}
          onChange={(e) => setAge(e.target.value)}
        />

        <button onClick={addPatient}>
          Add Patient
        </button>
      </div>

      <hr />

      <h2>Registered Patients</h2>

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Gender</th>
            <th>Age</th>
          </tr>
        </thead>

        <tbody>
          {patients.map((patient) => (
            <tr key={patient.id}>
              <td>{patient.full_name}</td>
              <td>{patient.phone}</td>
              <td>{patient.email}</td>
              <td>{patient.gender}</td>
              <td>{patient.age}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}