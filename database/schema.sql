CREATE DATABASE IF NOT EXISTS vmg_estimation;
USE vmg_estimation;

CREATE TABLE IF NOT EXISTS materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  material_name VARCHAR(150) NOT NULL,
  category VARCHAR(100) NOT NULL,
  standard_rate DECIMAL(10,2) NOT NULL,
  minimum_rate DECIMAL(10,2) NOT NULL,
  slab_length_inches DECIMAL(10,2) NOT NULL,
  slab_width_inches DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_material_name (material_name)
);

CREATE TABLE IF NOT EXISTS estimates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  estimate_number VARCHAR(40) NOT NULL UNIQUE,
  estimate_date DATE NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  transport_charge DECIMAL(12,2) NOT NULL DEFAULT 0,
  loading_charge DECIMAL(12,2) NOT NULL DEFAULT 0,
  unloading_charge DECIMAL(12,2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS estimate_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  estimate_id INT NOT NULL,
  material_id INT NOT NULL,
  calculation_type ENUM('direct_area', 'dimensions', 'running_feet') NOT NULL,
  length_inches DECIMAL(10,2),
  width_inches DECIMAL(10,2),
  quantity DECIMAL(10,2),
  running_feet DECIMAL(10,2),
  calculated_area DECIMAL(12,2) NOT NULL,
  slab_area DECIMAL(12,2) NOT NULL,
  slabs_required INT NOT NULL,
  standard_rate DECIMAL(10,2) NOT NULL,
  final_rate DECIMAL(10,2) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (estimate_id) REFERENCES estimates(id) ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES materials(id)
);

INSERT INTO materials (
  material_name,
  category,
  standard_rate,
  minimum_rate,
  slab_length_inches,
  slab_width_inches
) VALUES
('Black Galaxy Granite', 'Granite', 320.00, 285.00, 120.00, 72.00),
('Italian Marble White', 'Marble', 650.00, 590.00, 118.00, 70.00),
('Kota Stone', 'Stone', 95.00, 80.00, 96.00, 48.00)
ON DUPLICATE KEY UPDATE material_name = material_name;
