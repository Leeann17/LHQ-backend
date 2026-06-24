const express = require("express");
const router = express.Router();
const pool = require("../db");


router.get("/:doctorId", async (req, res) => {

  try {

    const { doctorId } = req.params;


    const result = await pool.query(
      `
      SELECT *
      FROM doctor_schedules
      WHERE doctor_id = $1
      ORDER BY day_of_week
      `,
      [doctorId]
    );


    res.json(result.rows);


  } catch (error) {


    console.error(error);


    res.status(500).json({
      error: "Failed to fetch schedules",
    });


  }

});


module.exports = router;