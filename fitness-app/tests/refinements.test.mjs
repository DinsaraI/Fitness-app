import assert from 'node:assert/strict'
import test from 'node:test'
import { equipmentLabels, readEquipment, writeEquipment } from '../src/data/equipment.ts'
import { groupMilestone, milestones, unrecorded } from '../src/data/muscles.ts'
import { validProfile, sampleProfile } from '../src/data/profile.ts'

test('old equipment labels, current IDs and optional details round trip', () => {
  const legacy = readEquipment(['Bodyweight','Gym access','Resistance bands','bodyweight'])
  assert.deepEqual(legacy.equipment,['bodyweight','gym_access','resistance_bands'])
  const ids = Object.keys(equipmentLabels)
  const result = readEquipment(writeEquipment(ids,'Foam roller'))
  assert.deepEqual(result,{equipment:ids,otherEquipment:'Foam roller'})
  assert.ok(validProfile({...sampleProfile,...result}))
  assert.ok(!validProfile({...sampleProfile,...result,otherEquipment:'x'.repeat(81)}))
})

test('all five recorded levels survive and unrecognized values stay unassessed', () => {
  assert.equal(Object.keys(milestones).length,5)
  Object.keys(milestones).forEach((value,i) => {
    assert.ok(groupMilestone('chest',{chest:value}).label.startsWith('Level ' + (i+1) + ' — '))
  })
  for (const value of [undefined,null,'future','constructor']) {
    assert.equal(groupMilestone('chest',{chest:value}),unrecorded)
  }
})
