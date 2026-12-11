'use client'

import { Switch } from '@/components/ui/Field'
import { setDataSaver, useDataSaver } from '@/lib/dataSaver'

/** One switch: photos and videos load only when tapped. Saved on this device only. */
export function DataSaverSetting() {
  const on = useDataSaver()
  return (
    <section aria-labelledby="data-saver">
      <h2 id="data-saver" className="mb-2 text-lg font-bold">
        Data
      </h2>
      <div className="card px-4">
        <Switch
          label="Data saver"
          description="Photos and videos load only when you tap them. Saves mobile data."
          checked={on}
          onChange={setDataSaver}
        />
      </div>
    </section>
  )
}
