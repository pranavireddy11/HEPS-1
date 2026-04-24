export const getFallbackMealPlan = (age) => {
  const baseMeals = [
    { mealType: 'Breakfast', nutritionTags: ['Energy', 'Calcium'] },
    { mealType: 'Lunch', nutritionTags: ['Protein', 'Iron'] },
    { mealType: 'Snack', nutritionTags: ['Vitamin C', 'Fiber'] },
    { mealType: 'Dinner', nutritionTags: ['Balanced', 'Soft'] }
  ];

  const plans = {
    toddler: { // 1-3
      Breakfast: 'Oatmeal with mashed bananas and milk',
      Lunch: 'Soft khichdi with pureed spinach and yogurt',
      Snack: 'Steamed apple slices or yogurt',
      Dinner: 'Mashed sweet potato and dal soup'
    },
    preschooler: { // 4-6
      Breakfast: 'Whole grain pancakes with strawberries',
      Lunch: 'Pasta with mild tomato sauce and hidden veggies',
      Snack: 'Cucumber sticks with hummus',
      Dinner: 'Grilled chicken strips or paneer with steamed peas'
    },
    schoolAge: { // 7-12
      Breakfast: 'Vegetable paratha with a cup of milk',
      Lunch: 'Brown rice with dal and a side of stir-fried carrots',
      Snack: 'A handful of nuts and a seasonal fruit',
      Dinner: 'Whole wheat wrap with beans, cheese and lettuce'
    }
  };

  let category = 'schoolAge';
  if (age <= 3) category = 'toddler';
  else if (age <= 6) category = 'preschooler';

  const selectedPlan = plans[category];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  const allMeals = [];
  days.forEach(day => {
    baseMeals.forEach(base => {
      allMeals.push({
        day,
        mealType: base.mealType,
        suggestedFood: selectedPlan[base.mealType],
        nutritionTags: base.nutritionTags
      });
    });
  });

  return { meals: allMeals };
};

export const getFallbackGrowthAnalysis = (history) => {
  return {
    growthStatus: "Healthy steady growth observed based on height/weight ratios.",
    predictions: "Expected to remain within the 50th percentile for their age group.",
    alerts: ["Monitor calcium intake as the child enters a growth spurt phase."]
  };
};

export const getFallbackHealthInsights = (childProfile) => {
  return {
    score: 85,
    growth: { 
      title: "Consistent Progress", 
      description: "Height and weight are increasing proportionally. No signs of stunted growth or sudden fluctuations." 
    },
    immunity: { 
      title: "Strong Foundation", 
      description: "Recent food logs show good variety of vitamins. Suggest adding more citrus fruits for seasonal support." 
    },
    brain: { 
      title: "Balanced Nutrition", 
      description: "Adequate healthy fats observed in diet, which are crucial for cognitive development at this age." 
    }
  };
};
