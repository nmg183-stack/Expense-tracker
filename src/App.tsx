import { useEffect, useState } from "react";
import "./App.css";
import { supabase } from "./supabaseClient";
import { Pie } from "react-chartjs-2";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale);

type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  created_at: string;
};

function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchExpenses = async () => {
    const { data, error } = await supabase.from("expenses").select("*");
    if (error) {
      console.log("Error fetching data:", error);
    } else {
      setExpenses(data || []);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const addExpense = async () => {
    if (!title || !amount) return;
    const { error } = await supabase.from("expenses").insert([
      { title, amount: Number(amount), category },
    ]);
    if (error) {
      console.log("Error adding expense:", error);
    } else {
      setTitle("");
      setAmount("");
      setCategory("Food");
      fetchExpenses();
    }
  };

  const deleteExpense = async (id: number) => {
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (error) {
      console.log("Error deleting expense:", error);
    } else {
      fetchExpenses();
    }
  };

  // Filter expenses by search term
  const filteredExpenses = expenses.filter((exp) =>
    exp.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pie chart data - group by category
  const categoryTotals = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  const pieData = {
    labels: Object.keys(categoryTotals),
    datasets: [
      {
        data: Object.values(categoryTotals),
        backgroundColor: ["#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0", "#9966FF"],
      },
    ],
  };

  // Line chart data - group by month
  const monthlyTotals = expenses.reduce((acc, exp) => {
    const date = new Date(exp.created_at);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    acc[key] = (acc[key] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  const sortedMonths = Object.keys(monthlyTotals).sort();

  const lineData = {
    labels: sortedMonths,
    datasets: [
      {
        label: "Monthly Spending",
        data: sortedMonths.map((m) => monthlyTotals[m]),
        borderColor: "#36A2EB",
        backgroundColor: "rgba(54, 162, 235, 0.2)",
        tension: 0.3,
      },
    ],
  };

  return (
    <div className="container">
      <h2>Expense Tracker</h2>
      <div className="formRow">
        <input type="text" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input type="number" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="Food">Food</option>
          <option value="Transport">Transport</option>
          <option value="Shopping">Shopping</option>
          <option value="Bills">Bills</option>
          <option value="Other">Other</option>
        </select>
        <button onClick={addExpense}>Add Expense</button>
      </div>

      {/* Search Bar */}
      <input
        type="text"
        placeholder="Search expenses..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{ marginBottom: "10px", width: "300px" }}
      />

      <h3>Total: ${expenses.reduce((sum, exp) => sum + exp.amount, 0).toFixed(2)}</h3>
      <ul>
        {filteredExpenses.map((exp) => (
          <li key={exp.id}>
            {exp.title} - ${exp.amount} ({exp.category})
            <button onClick={() => deleteExpense(exp.id)}>Delete</button>
          </li>
        ))}
      </ul>
      <h3>Spending by Category</h3>
      <div style={{ width: "300px" }}>
        <Pie data={pieData} />
      </div>
      <h3>Monthly Spending</h3>
      <div style={{ width: "500px" }}>
        <Line data={lineData} />
      </div>
    </div>
  );
}

export default App;