import { Link } from 'react-router-dom';
import { Laptop, Shirt, Home, Dumbbell, Sparkles } from 'lucide-react';

const categories = [
  {
    name: 'Electronics',
    slug: 'electronics',
    icon: Laptop,
    color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    count: 1250,
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    icon: Shirt,
    color: 'bg-pink-500/10 text-pink-600 dark:text-pink-400',
    count: 3420,
  },
  {
    name: 'Home & Garden',
    slug: 'home-garden',
    icon: Home,
    color: 'bg-green-500/10 text-green-600 dark:text-green-400',
    count: 890,
  },
  {
    name: 'Sports',
    slug: 'sports',
    icon: Dumbbell,
    color: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
    count: 560,
  },
  {
    name: 'Beauty',
    slug: 'beauty',
    icon: Sparkles,
    color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    count: 780,
  },
];

export function CategoriesSection() {
  return (
    <section className="py-6 bg-secondary/30">
      <div className="container-main">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold mb-2">Shop by Category</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map(category => (
            <Link
              key={category.slug}
              to={`/category/${category.slug}`}
              className="group p-6 rounded-xl bg-card border border-border hover:border-primary/50 transition-all hover:shadow-lg text-center"
            >
              <div className={`w-14 h-14 rounded-xl ${category.color} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform`}>
                <category.icon className="h-7 w-7" />
              </div>
              <h3 className="font-semibold mb-1">{category.name}</h3>
              <p className="text-sm text-muted-foreground">{category.count.toLocaleString()} products</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
