import type { Rule } from './types.ts'

// Starting data, written to data/rules.json the first time the server runs.
export const SEED_RULES: Rule[] = [
  {
    id: 'motor-private-base-rate',
    name: 'Motor Private – Base rate',
    product: 'Motor Private',
    status: 'active',
    whenOff: 'refer', // no base rate means no price, so a person must check it
    order: 1,
    updatedBy: 'Abhishek',
    updatedAt: '2026-12-09T09:30:00.000Z',
    table: {
      hitPolicy: 'first',
      inputs: [{ id: 'in_type', name: 'Vehicle type', field: 'vehicleType' }],
      outputs: [{ id: 'out_rate', name: 'Base rate', field: 'baseRate' }],
      rules: [
        { _id: 'r1', in_type: "'private'", out_rate: '0.03' },
        { _id: 'r2', in_type: "'commercial'", out_rate: '0.05' },
      ],
    },
  },
  {
    id: 'motor-private-extra-charges',
    name: 'Motor Private – Extra charges',
    product: 'Motor Private',
    status: 'active',
    whenOff: 'skip', // price uses only the base rate
    order: 2,
    updatedBy: 'Abhishek',
    updatedAt: '2026-12-09T09:45:00.000Z',
    table: {
      hitPolicy: 'collect', // every matching row applies; charges add up
      inputs: [
        { id: 'in_car', name: 'Car age', field: 'carAge' },
        { id: 'in_driver', name: 'Driver age', field: 'driverAge' },
      ],
      outputs: [
        { id: 'out_charge', name: 'Extra charge', field: 'extraCharge' },
        { id: 'out_action', name: 'Action', field: 'action' },
      ],
      rules: [
        { _id: 'r1', in_car: '> 10', in_driver: '', out_charge: '0.25', out_action: "'refer'" },
        { _id: 'r2', in_car: '', in_driver: '< 25', out_charge: '0.30', out_action: "'refer'" },
        { _id: 'r3', in_car: '> 20', in_driver: '', out_charge: '', out_action: "'decline'" },
      ],
    },
  },
  {
    id: 'motor-commercial-base-rate',
    name: 'Motor Commercial – Base rate',
    product: 'Motor Commercial',
    status: 'inactive',
    whenOff: 'refer',
    order: 1,
    updatedBy: 'Ravi',
    updatedAt: '2026-12-02T11:00:00.000Z',
    table: {
      hitPolicy: 'first',
      inputs: [{ id: 'in_type', name: 'Vehicle type', field: 'vehicleType' }],
      outputs: [{ id: 'out_rate', name: 'Base rate', field: 'baseRate' }],
      rules: [{ _id: 'r1', in_type: "'commercial'", out_rate: '0.05' }],
    },
  },
]
