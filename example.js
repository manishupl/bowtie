// This fictional example is public. Import private data using the browser controls.
const firstTitle = "Example · Water tank";
const initial = JSON.stringify({
  "hazard": "Water stored in an elevated service tank during automatic filling",
  "top_event": "Water overflows from the service tank",
  "threats": [
    {
      "name": "Inlet valve stays open",
      "barriers": [
        {
          "name": "Automatic level controller closes the inlet valve at the normal fill level.",
          "status": "active"
        },
        {
          "name": "Independent high-level switch stops the transfer pump.",
          "status": "active"
        },
        {
          "name": "Remote indication of the inlet valve position.",
          "status": "missing"
        }
      ]
    },
    {
      "name": "Level reading is too low",
      "barriers": [
        {
          "name": "Operator compares the level display with the sight gauge at the start of the shift.",
          "status": "active"
        },
        {
          "name": "A separate float switch cuts off the incoming water.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Manual filling is left unattended",
      "barriers": [
        {
          "name": "A timed fill cycle limits the pump run time.",
          "status": "active"
        },
        {
          "name": "A local sounder signals that the fill cycle has ended.",
          "status": "missing"
        }
      ]
    }
  ],
  "consequences": [
    {
      "name": "Water reaches a walkway",
      "barriers": [
        {
          "name": "The overflow pipe directs excess water to a collection pit.",
          "status": "active"
        },
        {
          "name": "A raised kerb separates the tank area from the walkway.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Stored goods get wet",
      "barriers": [
        {
          "name": "A floor drain diverts water away from the storage area.",
          "status": "active"
        },
        {
          "name": "Pallets keep cartons clear of standing water.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Loss of stored water",
      "barriers": [
        {
          "name": "An overflow alarm alerts the operator to stop the water supply.",
          "status": "active"
        },
        {
          "name": "A return tank collects overflow for reuse.",
          "status": "active"
        }
      ]
    }
  ],
  "escalation_factors": [
    {
      "name": "Valve actuator sticks",
      "side": "left",
      "target_threat": "Inlet valve stays open",
      "target_barrier": "Automatic level controller closes the inlet valve at the normal fill level.",
      "barriers": [
        {
          "name": "The maintenance team checks full valve travel during a routine test.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Switch contact fails",
      "side": "left",
      "target_threat": "Inlet valve stays open",
      "target_barrier": "Independent high-level switch stops the transfer pump.",
      "barriers": [
        {
          "name": "The team tests the trip function on the planned inspection date.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Sight gauge is obscured",
      "side": "left",
      "target_threat": "Level reading is too low",
      "target_barrier": "Operator compares the level display with the sight gauge at the start of the shift.",
      "barriers": [
        {
          "name": "The operator checks that the gauge is clear before taking a reading.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Deposits restrict float travel",
      "side": "left",
      "target_threat": "Level reading is too low",
      "target_barrier": "A separate float switch cuts off the incoming water.",
      "barriers": [
        {
          "name": "The tank inspection includes cleaning the float and checking free movement.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Timer setting is changed",
      "side": "left",
      "target_threat": "Manual filling is left unattended",
      "target_barrier": "A timed fill cycle limits the pump run time.",
      "barriers": [
        {
          "name": "Only authorised personnel can change the timer setting.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Debris blocks the pipe",
      "side": "right",
      "target_consequence": "Water reaches a walkway",
      "target_barrier": "The overflow pipe directs excess water to a collection pit.",
      "barriers": [
        {
          "name": "An inspection covers the pipe opening and discharge route.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Kerb is damaged",
      "side": "right",
      "target_consequence": "Water reaches a walkway",
      "target_barrier": "A raised kerb separates the tank area from the walkway.",
      "barriers": [
        {
          "name": "The inspection checklist includes the condition of the kerb.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Drain grille is blocked",
      "side": "right",
      "target_consequence": "Stored goods get wet",
      "target_barrier": "A floor drain diverts water away from the storage area.",
      "barriers": [
        {
          "name": "Housekeeping includes clearing debris from the drain grille.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Cartons are put on the floor",
      "side": "right",
      "target_consequence": "Stored goods get wet",
      "target_barrier": "Pallets keep cartons clear of standing water.",
      "barriers": [
        {
          "name": "Floor markings identify the pallet storage area.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Alarm is muted",
      "side": "right",
      "target_consequence": "Loss of stored water",
      "target_barrier": "An overflow alarm alerts the operator to stop the water supply.",
      "barriers": [
        {
          "name": "The operator checks the alarm before the next fill cycle.",
          "status": "active"
        }
      ]
    },
    {
      "name": "Return tank is already full",
      "side": "right",
      "target_consequence": "Loss of stored water",
      "target_barrier": "A return tank collects overflow for reuse.",
      "barriers": [
        {
          "name": "A level indicator shows the available collection capacity.",
          "status": "active"
        }
      ]
    }
  ]
}, null, 2);
