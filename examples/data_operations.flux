# FILENAME: examples/data_operations.flux
# Data Transformation Examples

# Example 1: Grouping data
~ [
  {name: "Alice", department: "Engineering", salary: 80000},
  {name: "Bob", department: "Marketing", salary: 60000},
  {name: "Charlie", department: "Engineering", salary: 90000},
  {name: "Diana", department: "Marketing", salary: 70000}
] 
| group_by("department")
| print()

# Example 2: Sorting and extracting
~ [
  {product: "Laptop", price: 1200, category: "Electronics"},
  {product: "Book", price: 20, category: "Education"}, 
  {product: "Phone", price: 800, category: "Electronics"},
  {product: "Notebook", price: 5, category: "Education"}
]
| sort_by("price")
| pluck("product")
| print()

# Example 3: Filtering and counting
~ [
  {user: "alice", active: true, login_count: 15},
  {user: "bob", active: false, login_count: 3},
  {user: "charlie", active: true, login_count: 8},
  {user: "diana", active: true, login_count: 12}
]
| filter_by("active", true)
| count()
| print()

# Example 4: Remove duplicates
~ ["apple", "banana", "apple", "cherry", "banana"]
| unique()
| print()

# Example 5: Complex data pipeline
~ [
  {name: "Alice", age: 25, city: "New York"},
  {name: "Bob", age: 30, city: "London"}, 
  {name: "Charlie", age: 25, city: "New York"},
  {name: "Diana", age: 35, city: "Paris"}
]
| group_by("city")
| print()
