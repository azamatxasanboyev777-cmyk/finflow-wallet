ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS location_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

UPDATE transactions SET location_name = 'Korzinka Chilonzor, Toshkent', latitude = 41.2858, longitude = 69.2036
WHERE description = 'Supermarket xaridlari' AND location_name = '';

UPDATE transactions SET location_name = 'Yunusobod Payme nuqtasi, Toshkent', latitude = 41.3667, longitude = 69.2869
WHERE description = 'Elektr va internet to''lovi' AND location_name = '';

UPDATE transactions SET location_name = 'IT Park, Mirzo Ulug''bek, Toshkent', latitude = 41.3409, longitude = 69.3368
WHERE description = 'Online kurs obunasi' AND location_name = '';

UPDATE transactions SET location_name = 'Amir Temur xiyoboni, Toshkent', latitude = 41.3111, longitude = 69.2797
WHERE description = 'Taksi va yo''l xarajatlari' AND location_name = '';

UPDATE transactions SET location_name = 'Tashkent City Park, Shayxontohur', latitude = 41.3167, longitude = 69.2484
WHERE description = 'Tushlik va kofe' AND location_name = '';
