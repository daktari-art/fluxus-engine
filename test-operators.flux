# Comprehensive Operator Test
# Testing all core operators work correctly

# Arithmetic tests
~ 5 | add(3) | print        # Expected: 8
~ 10 | subtract(4) | print  # Expected: 6
~ 3 | multiply(4) | print   # Expected: 12  
~ 15 | divide(3) | print    # Expected: 5

# String tests
~ "  hello  " | trim | print        # Expected: "hello"
~ "hello" | to_upper | print        # Expected: "HELLO"
~ "HELLO" | to_lower | print        # Expected: "hello"
~ "hello" | concat(" world") | print # Expected: "hello world"

# Basic collection tests
~ [1, 2, 3] | print                 # Expected: [1, 2, 3]

# Print test
~ "Operator test completed" | print
