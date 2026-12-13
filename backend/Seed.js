
// backend/seed.js

require('dotenv').config()
const mongoose = require('mongoose')

const Car = require('./models/Car')
const Blog = require('./models/Blog')


const cars = [
  {
    name: 'Toyota Camry',
    model: 'Camry',
    brand: 'Toyota',
    year: 2023,
    price: 8000,
    mileage: '12000 km',
    fuel: 'Petrol',
    transmission: 'Automatic',
    condition: 'Used',
    type: 'Sedan',
    image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800',
    description: 'Premium sedan offering comfortable seating, smooth performance and a spacious interior for city and long-distance travel.',
    inStock: true
  },
  {
    name: 'BMW X5',
    model: 'X5',
    brand: 'BMW',
    year: 2024,
    price: 22000,
    mileage: '5000 km',
    fuel: 'Diesel',
    transmission: 'Automatic',
    condition: 'New',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800',
    description: 'Luxury SUV featuring a premium interior, powerful performance, advanced technology and excellent passenger comfort.',
    inStock: true
  },
  {
    name: 'Tesla Model 3',
    model: 'Model 3',
    brand: 'Tesla',
    year: 2024,
    price: 15000,
    mileage: '3000 km',
    fuel: 'Electric',
    transmission: 'Automatic',
    condition: 'New',
    type: 'Sedan',
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800',
    description: 'Modern electric sedan with advanced technology, quiet operation and impressive driving performance.',
    inStock: true
  },
  {
    name: 'Honda Civic',
    model: 'Civic',
    brand: 'Honda',
    year: 2022,
    price: 6000,
    mileage: '18000 km',
    fuel: 'Petrol',
    transmission: 'Manual',
    condition: 'Used',
    type: 'Sedan',
    image: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?w=800',
    description: 'Stylish and fuel-efficient sedan with comfortable seating and reliable everyday performance.',
    inStock: true
  },
  {
    name: 'Ford Mustang',
    model: 'Mustang',
    brand: 'Ford',
    year: 2023,
    price: 22000,
    mileage: '8000 km',
    fuel: 'Petrol',
    transmission: 'Automatic',
    condition: 'Used',
    type: 'Coupe',
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800',
    description: 'Sports coupe with distinctive styling, powerful performance and a premium driving experience.',
    inStock: true
  },
  {
    name: 'Toyota Hilux',
    model: 'Hilux',
    brand: 'Toyota',
    year: 2023,
    price: 16000,
    mileage: '10000 km',
    fuel: 'Diesel',
    transmission: 'Manual',
    condition: 'Used',
    type: 'Pickup',
    image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800',
    description: 'Strong and dependable pickup suitable for rough roads, outdoor adventures and long-distance journeys.',
    inStock: true
  },
  {
    name: 'Hyundai Tucson',
    model: 'Tucson',
    brand: 'Hyundai',
    year: 2024,
    price: 9000,
    mileage: '2000 km',
    fuel: 'Hybrid',
    transmission: 'Automatic',
    condition: 'New',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=800',
    description: 'Modern SUV offering comfort, efficient performance, spacious interiors and advanced safety features.',
    inStock: true
  },
  {
    name: 'Volkswagen Golf',
    model: 'Golf',
    brand: 'Volkswagen',
    year: 2022,
    price: 6000,
    mileage: '15000 km',
    fuel: 'Petrol',
    transmission: 'Automatic',
    condition: 'Used',
    type: 'Hatchback',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800',
    description: 'Practical hatchback offering comfortable seating, good handling and convenient city driving.',
    inStock: true
  },
  {
    name: 'Suzuki Swift',
    model: 'Swift',
    brand: 'Suzuki',
    year: 2024,
    price: 4500,
    mileage: '4000 km',
    fuel: 'Petrol',
    transmission: 'Manual',
    condition: 'New',
    type: 'Hatchback',
    image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800',
    description: 'Compact and economical hatchback suitable for city driving, short trips and everyday transportation.',
    inStock: true
  },
  {
    name: 'Suzuki Dzire',
    model: 'Dzire',
    brand: 'Suzuki',
    year: 2023,
    price: 5000,
    mileage: '9000 km',
    fuel: 'Petrol',
    transmission: 'Manual',
    condition: 'Used',
    type: 'Sedan',
    image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800',
    description: 'Affordable and fuel-efficient sedan with comfortable seating and practical luggage space.',
    inStock: true
  },
  {
    name: 'Hyundai Creta',
    model: 'Creta',
    brand: 'Hyundai',
    year: 2024,
    price: 8000,
    mileage: '3500 km',
    fuel: 'Diesel',
    transmission: 'Automatic',
    condition: 'New',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800',
    description: 'Compact family SUV with comfortable interiors, good ground clearance and modern features.',
    inStock: true
  },
  {
    name: 'Mahindra Scorpio',
    model: 'Scorpio',
    brand: 'Mahindra',
    year: 2023,
    price: 10500,
    mileage: '11000 km',
    fuel: 'Diesel',
    transmission: 'Manual',
    condition: 'Used',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800',
    description: 'Powerful SUV suitable for family travel, highway journeys and challenging road conditions.',
    inStock: true
  },
  {
    name: 'Toyota Fortuner',
    model: 'Fortuner',
    brand: 'Toyota',
    year: 2024,
    price: 15000,
    mileage: '6000 km',
    fuel: 'Diesel',
    transmission: 'Automatic',
    condition: 'New',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=800',
    description: 'Premium full-size SUV offering powerful performance, spacious seating and excellent road presence.',
    inStock: true
  },
  {
    name: 'Kia Seltos',
    model: 'Seltos',
    brand: 'Kia',
    year: 2023,
    price: 8000,
    mileage: '7500 km',
    fuel: 'Petrol',
    transmission: 'Automatic',
    condition: 'Used',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800',
    description: 'Modern compact SUV with attractive styling, comfortable interiors and convenient technology.',
    inStock: true
  },
  {
    name: 'Suzuki Brezza',
    model: 'Brezza',
    brand: 'Suzuki',
    year: 2024,
    price: 7000,
    mileage: '4000 km',
    fuel: 'Petrol',
    transmission: 'Automatic',
    condition: 'New',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800',
    description: 'Compact SUV offering practical space, efficient performance and comfortable city driving.',
    inStock: true
  },
  {
    name: 'Honda City',
    model: 'City',
    brand: 'Honda',
    year: 2023,
    price: 6500,
    mileage: '8500 km',
    fuel: 'Petrol',
    transmission: 'Automatic',
    condition: 'Used',
    type: 'Sedan',
    image: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=800',
    description: 'Comfortable mid-size sedan with refined performance, spacious seating and a stylish design.',
    inStock: true
  },
  {
    name: 'Toyota Corolla',
    model: 'Corolla',
    brand: 'Toyota',
    year: 2022,
    price: 7000,
    mileage: '14000 km',
    fuel: 'Petrol',
    transmission: 'Automatic',
    condition: 'Used',
    type: 'Sedan',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800',
    description: 'Reliable sedan known for comfortable driving, practical design and dependable performance.',
    inStock: true
  },
  {
    name: 'BYD Atto 3',
    model: 'Atto 3',
    brand: 'BYD',
    year: 2024,
    price: 9000,
    mileage: '2500 km',
    fuel: 'Electric',
    transmission: 'Automatic',
    condition: 'New',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800',
    description: 'Electric family SUV offering modern technology, quiet performance and a spacious cabin.',
    inStock: true
  },
  {
    name: 'Tata Nexon EV',
    model: 'Nexon EV',
    brand: 'Tata',
    year: 2024,
    price: 6500,
    mileage: '3000 km',
    fuel: 'Electric',
    transmission: 'Automatic',
    condition: 'New',
    type: 'SUV',
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800',
    description: 'Compact electric SUV offering economical travel, modern features and comfortable seating.',
    inStock: true
  },
  {
    name: 'Toyota Hiace',
    model: 'Hiace',
    brand: 'Toyota',
    year: 2023,
    price: 12000,
    mileage: '13000 km',
    fuel: 'Diesel',
    transmission: 'Manual',
    condition: 'Used',
    type: 'MPV',
    image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800',
    description: 'Spacious passenger van ideal for group travel, family trips and comfortable transportation.',
    inStock: true
  }
]



const blogs = [
  {
    title: 'How to Choose the Perfect Rental Car',
    excerpt: 'A practical guide to selecting a rental car based on your budget, destination, passengers and travel requirements.',
    content: `
Choosing the right rental car can make a significant difference to your travel experience. Before booking, consider where you are travelling, how many people will be joining you and how much luggage you need to carry.

For everyday city travel, a hatchback or compact sedan is often a practical choice because it is easier to drive and park. For family holidays, longer journeys or trips involving rougher roads, an SUV may offer more space and ground clearance. If you are travelling with a larger group, consider a spacious passenger vehicle.

Your budget is another important factor. Compare the daily rental price, fuel expenses, security deposit and any additional service charges before making a decision.

At ZoomCar, customers can explore different vehicle categories, compare rental prices and select a vehicle that matches their travel needs. Always review the vehicle condition, rental terms and included services before confirming your booking.
    `,
    image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800',
    category: 'Car Rental',
    author: 'Admin'
  },

  {
    title: 'Top Benefits of Renting a Car',
    excerpt: 'Discover how renting a car provides flexibility, convenience and freedom for personal trips, holidays and special occasions.',
    content: `
Renting a car is a convenient option for people who need transportation without owning a vehicle. Whether you are travelling for work, attending an event or planning a holiday, a rental car gives you greater control over your journey.

One major benefit is flexibility. You can select a vehicle according to your requirements and travel at your preferred time. Renting also allows you to choose different types of vehicles for different occasions, such as a compact car for city travel or an SUV for a family trip.

Another advantage is avoiding the responsibilities associated with long-term vehicle ownership, including regular maintenance, insurance arrangements and depreciation.

Car rentals are also useful for visitors who need temporary transportation during their stay. However, it is important to check the rental agreement, insurance coverage, mileage limits and fuel policy before booking.

With a suitable vehicle and clear rental terms, renting a car can make travelling more comfortable and convenient.
    `,
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800',
    category: 'Travel',
    author: 'Admin'
  },

  {
    title: 'Essential Tips for a Safe Road Trip in Nepal',
    excerpt: 'Prepare for your next journey with practical advice on vehicle checks, road conditions, weather and responsible driving.',
    content: `
Travelling by road in Nepal can be an enjoyable experience, with opportunities to explore cities, hills, mountains and beautiful natural destinations. However, proper preparation is important before starting a long journey.

Begin by checking the vehicle. Inspect the tyres, brakes, headlights, indicators, engine condition and fuel level. Make sure the spare tyre and basic emergency equipment are available.

Road and weather conditions should also influence your travel plans. Some routes include narrow roads, steep sections and sharp turns. During the monsoon season, rainfall can create slippery surfaces, poor visibility and unexpected road delays. Check route conditions and weather information before departure.

Always carry your valid driving licence and relevant vehicle documents. Take sufficient breaks during long journeys and avoid driving when tired.

Finally, keep emergency contact information available and inform someone about your travel plans. Responsible driving and basic preparation can make your road trip safer and more enjoyable.
    `,
    image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
    category: 'Travel Tips',
    author: 'Admin'
  },

  {
    title: 'What to Check Before Renting a Car',
    excerpt: 'Use this simple checklist to inspect a rental vehicle, review its documents and avoid unexpected problems during your trip.',
    content: `
Before collecting a rental car, take a few minutes to inspect the vehicle carefully. A proper inspection helps you understand its condition and reduces the possibility of disagreements when returning it.

Start with the exterior. Check for scratches, dents, damaged lights, broken mirrors and any existing body damage. Take clear photographs or videos of the vehicle from different angles and make sure existing damage is recorded by the rental provider.

Next, inspect the interior. Check the seats, seat belts, air conditioning, dashboard indicators, windows and door locks. Confirm that important equipment such as the spare tyre, jack and basic tools is available.

You should also review the rental agreement. Confirm the daily price, booking period, security deposit, fuel policy, mileage restrictions, insurance coverage and return conditions.

Ask the rental provider about emergency assistance and what to do if the vehicle develops a mechanical problem.

A careful inspection and a clear agreement will help you begin your journey with greater confidence.
    `,
    image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800',
    category: 'Rental Guide',
    author: 'Admin'
  },

  {
    title: 'A Complete Guide to Understanding Car Rental Costs',
    excerpt: 'Learn about daily rental rates, deposits, fuel expenses, additional charges and how to plan your transportation budget.',
    content: `
Understanding the total cost of a rental vehicle is important before confirming a booking. The advertised daily price is only one part of the overall expense.

The basic rental charge is usually calculated according to the number of days you keep the vehicle. For example, a vehicle with a daily rate of Rs. 6,000 would cost Rs. 18,000 for three rental days, before any additional charges.

Other expenses may include fuel, a refundable security deposit, delivery or pickup services, additional driver fees and charges for returning the vehicle late. The exact charges depend on the rental provider's terms.

Insurance arrangements should also be reviewed. Ask what coverage is included, what exclusions apply and whether you may be responsible for certain repair costs in case of damage.

Before payment, request a clear breakdown of the total amount. Read the cancellation and refund policies carefully.

Planning your expenses in advance helps you choose a suitable vehicle while staying within your travel budget.
    `,
    image: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?w=800',
    category: 'Rental Guide',
    author: 'Admin'
  },

  {
    title: 'Best Vehicles for Family Travel in Nepal',
    excerpt: 'Explore the features to consider when selecting a comfortable and practical vehicle for family holidays and group journeys.',
    content: `
Choosing the right vehicle for a family trip involves more than simply comparing prices. Passenger capacity, luggage space, comfort and road conditions should all be considered.

For small families travelling within cities, a sedan or hatchback may provide sufficient seating and luggage space. For larger families or journeys involving additional luggage, an SUV can be a more practical option.

Comfort is especially important on longer journeys. Look for comfortable seats, working air conditioning, sufficient legroom and useful safety features. If travelling with children, make sure appropriate child seating arrangements can be provided.

Nepal offers many different travel environments, from busy urban roads to hilly highways and countryside routes. Select a vehicle that suits your planned destination rather than choosing only based on appearance.

Before booking, confirm the seating capacity, luggage capacity and whether a professional driver is available if required.

A suitable rental vehicle can help make family travel more convenient and enjoyable.
    `,
    image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800',
    category: 'Travel',
    author: 'Admin'
  },

  {
    title: 'Self-Drive vs Chauffeur-Driven Car Rental',
    excerpt: 'Compare self-drive and chauffeur-driven rental options to decide which arrangement best suits your travel plans.',
    content: `
When renting a car, one important decision is whether to drive yourself or choose a vehicle with a professional driver. Both options offer different advantages depending on your experience and travel requirements.

Self-drive rentals provide independence and flexibility. You can plan your own schedule, choose your stops and travel at your preferred pace. This option is suitable for customers who have the required driving licence and experience and who meet the rental provider's eligibility conditions.

Chauffeur-driven rentals offer convenience because you do not need to focus on driving or navigation. They may be useful for visitors who are unfamiliar with local routes, business travellers and group journeys.

Before selecting either option, check whether the rental provider offers the service, what documents are required and whether the advertised price includes the driver.

Also clarify who is responsible for fuel, parking, accommodation for the driver on long journeys and other travel expenses.

Choosing the right arrangement depends on your comfort, experience, budget and destination.
    `,
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800',
    category: 'Rental Guide',
    author: 'Admin'
  },

  {
    title: 'How to Prepare Your Car for a Long Journey',
    excerpt: 'Important vehicle checks and preparation tips to consider before travelling long distances by road.',
    content: `
Long-distance travel requires more preparation than a short city drive. Before leaving, make sure the rental vehicle is in suitable condition for the planned journey.

Start by checking tyre pressure, tyre condition, brakes, lights, engine oil, coolant and windshield wipers. Confirm that the vehicle has enough fuel and that essential equipment such as a spare tyre and jack is available.

Plan your route in advance and identify suitable places to stop for food, rest and refuelling. Download useful maps or navigation information in case mobile network coverage becomes limited during your journey.

Carry necessary personal documents, your driving licence, relevant vehicle documents, drinking water and a basic first-aid kit.

Avoid overloading the vehicle and make sure luggage is stored securely. Take breaks during long journeys and never ignore warning lights or unusual noises.

If you notice a mechanical issue, contact the rental provider before continuing. Proper preparation helps reduce avoidable problems along the way.
    `,
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800',
    category: 'Car Maintenance',
    author: 'Admin'
  },

  {
    title: 'Why Booking Your Rental Car in Advance Matters',
    excerpt: 'Find out how early booking helps you compare vehicle options, organize your journey and avoid last-minute stress.',
    content: `
Planning your transportation early can make a major difference to your travel experience. Booking a rental car in advance gives you more time to compare vehicles and choose one that suits your needs.

During holidays, festivals and busy travel periods, popular vehicle categories may become unavailable quickly. An early reservation can make it easier to find a suitable vehicle for your preferred dates.

Advance booking also provides time to review the rental price, security deposit, cancellation conditions, pickup location and required documents. You can ask questions and clarify any additional charges before making payment.

Before confirming the reservation, carefully check the pickup date, return date and vehicle details. Keep your booking confirmation and payment information available.

It is also a good idea to confirm the reservation with the rental provider shortly before your trip.

At ZoomCar, customers can explore available vehicles and plan their rental arrangements in advance for a more organized travel experience.
    `,
    image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800',
    category: 'Booking Tips',
    author: 'Admin'
  },

  {
    title: 'Electric Cars: Are They a Good Choice for Your Next Trip?',
    excerpt: 'Understand the advantages of electric vehicles and the charging considerations to make before renting one.',
    content: `
Electric vehicles are becoming an increasingly visible part of modern transportation. They offer several benefits, including quiet operation, smooth acceleration and reduced local exhaust emissions while driving.

An electric rental car can be a convenient choice for shorter journeys when suitable charging facilities are available. However, planning is especially important before taking an electric vehicle on a longer trip.

Check the vehicle's estimated driving range and understand that actual range may vary with driving style, road conditions, speed, weather and use of air conditioning. Identify compatible charging locations along your route and allow sufficient time for charging.

Before booking, ask the rental provider about charging equipment, battery condition, charging costs and the expected battery level at pickup and return.

For journeys involving remote destinations or areas with limited charging infrastructure, a conventional vehicle may be more practical.

By understanding these considerations, you can decide whether an electric rental car is suitable for your journey.
    `,
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800',
    category: 'Electric Vehicles',
    author: 'Admin'
  },

  {
    title: 'Understanding Rental Agreements Before You Drive',
    excerpt: 'Know what to look for in a car rental agreement, including booking dates, deposits, insurance and vehicle return conditions.',
    content: `
A rental agreement explains the responsibilities of both the customer and the vehicle rental provider. Understanding its terms before collecting the car can prevent confusion later.

Start by checking the vehicle details, rental start date, return date and agreed daily price. Make sure the rental period and total amount match what you discussed during booking.

Pay particular attention to the security deposit. Ask how much must be paid, under what conditions deductions can be made and when the remaining amount will be refunded.

Review the insurance coverage, damage policy, mileage limits, fuel arrangements and restrictions on vehicle use. If the agreement includes additional fees, ask the provider to explain when they apply.

The return procedure is equally important. Confirm the return location, expected fuel level, acceptable vehicle condition and charges for delayed returns.

Keep a copy of the agreement and payment receipt for reference. Never sign an agreement containing terms you do not understand.

Clear communication before collecting the vehicle makes the rental process more transparent for everyone.
    `,
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800',
    category: 'Rental Guide',
    author: 'Admin'
  }
]
    

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI)

    console.log(' MongoDB connected')

    for (const car of cars) {
      await Car.updateOne(
        {
          name: car.name,
          model: car.model,
          year: car.year
        },
        { $set: car },
        { upsert: true }
      )
    }

    console.log(' Cars added successfully')

    for (const blog of blogs) {
      await Blog.updateOne(
        { title: blog.title },
        { $set: blog },
        { upsert: true }
      )
    }

    console.log('Blogs added successfully')
    console.log(' Database seeding completed!')

  } catch (error) {
    console.error(' Seeding error:', error.message)
  } finally {
    await mongoose.connection.close()
  }
}

seedDatabase()
