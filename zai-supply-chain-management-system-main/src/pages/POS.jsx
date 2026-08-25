import React, { useState, useEffect, useContext } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { supabase } from '../utils/supabase';
import { SessionContext } from '../contexts/SessionContext';
import { MdPointOfSale, MdDelete, MdReceipt, MdClose } from 'react-icons/md';
import { FaMoneyBillWave, FaMobileAlt, FaShoppingCart } from 'react-icons/fa';

// Same product fetch as the customer side's BookTable.jsx Step2
// (products + product_variants, is_available=true) — this is the
// admin POS on top of that same data, wrapped in AdminLayout instead
// of MainLayout.
const POS = () => {
  const { profile } = useContext(SessionContext);
  const [products, setProducts] = useState([]);
  const [stockMap, setStockMap] = useState({}); // product_id -> quantity
  const [activeTab, setActiveTab] = useState('Food');
  const [cart, setCart] = useState([]);
  const [variantPicker, setVariantPicker] = useState(null); // product with variants being picked
  const [receipt, setReceipt] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(true);
  const tabs = ['Food', 'Beverages'];

  useEffect(() => { fetchProducts(); }, []);

  const fetchProducts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select(`*, product_variants ( id, variant_name, price, is_available )`)
      .eq('is_available', true);
    if (error) console.error('PRODUCT FETCH ERROR:', error);
    if (data) setProducts(data);

    const { data: stock } = await supabase.from('stock_monitoring').select('product_id, quantity');
    if (stock) {
      const map = {};
      stock.forEach(s => { map[s.product_id] = s.quantity; });
      setStockMap(map);
    }
    setLoading(false);
  };

  const hasVariants = (product) => product.product_variants && product.product_variants.length > 0;
  const stockOf = (productId) => stockMap[productId] ?? 0;

  const addToCart = (product, variant = null) => {
    const stock = stockOf(product.id);
    if (stock <= 0) { alert(`${product.product_name} is out of stock.`); return; }

    const key = variant ? `${product.id}-${variant.id}` : product.id;
    const inCartQty = cart.filter(c => c.cartKey === key).reduce((s, c) => s + c.qty, 0);
    if (inCartQty >= stock) { alert(`Only ${stock} in stock.`); return; }

    setCart(prev => {
      const existing = prev.find(c => c.cartKey === key);
      if (existing) {
        return prev.map(c => c.cartKey === key ? { ...c, qty: c.qty + 1 } : c);
      }
      return [...prev, {
        cartKey: key,
        id: product.id,
        product_name: product.product_name,
        variant_id: variant?.id || null,
        variant_name: variant?.variant_name || null,
        price: Number(variant ? variant.price : product.price),
        qty: 1,
      }];
    });
    setVariantPicker(null);
  };

  const handleProductClick = (product) => {
    if (hasVariants(product)) setVariantPicker(product);
    else addToCart(product);
  };

  const updateQty = (cartKey, delta) => {
    setCart(prev =>
      prev.map(c => c.cartKey === cartKey ? { ...c, qty: c.qty + delta } : c).filter(c => c.qty > 0)
    );
  };

  const clearCart = () => {
    if (cart.length === 0) return;
    if (confirm('Clear all items from cart?')) setCart([]);
  };

  const total = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const filtered = products.filter(p => p.category === activeTab);

  const handlePayment = async (method) => {
    if (cart.length === 0) { alert('Cart is empty.'); return; }
    if (!profile?.id) { alert('Session expired. Please log in again.'); return; }
    setProcessing(true);

    const { data: txData, error: txError } = await supabase
      .from('sales_transactions')
      .insert({
        staff_id: profile.id,
        total_amount: total,
        payment_method: method,
        items: cart.map(({ cartKey, ...item }) => item),
      })
      .select()
      .single();

    if (txError) {
      console.error('TRANSACTION ERROR:', txError);
      alert(`Transaction failed: ${txError.message}`);
      setProcessing(false);
      return;
    }

    // Decrement stock per product (stock is tracked per product, not per variant)
    const qtyByProduct = {};
    cart.forEach(item => { qtyByProduct[item.id] = (qtyByProduct[item.id] || 0) + item.qty; });
    for (const [productId, qty] of Object.entries(qtyByProduct)) {
      const newQty = Math.max(0, stockOf(productId) - qty);
      await supabase
        .from('stock_monitoring')
        .update({ quantity: newQty, last_updated: new Date().toISOString() })
        .eq('product_id', productId);
    }

    await supabase.from('audit_logs').insert({
      user_id: profile.id,
      action: 'POS_TRANSACTION',
      table_name: 'sales_transactions',
      record_id: txData.id,
      details: `${method} payment of ₱${total.toFixed(2)} — ${cart.length} item(s) processed by ${profile.first_name} ${profile.last_name}`,
    });

    setReceipt({ ...txData, cartItems: cart, method });
    setCart([]);
    fetchProducts();
    setProcessing(false);
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
        <MdPointOfSale className="text-gray-400" />
        Point-of-Sale
      </h1>
      <p className="text-gray-500 text-sm mb-6">Process walk-in food and beverage orders</p>

      {/* Variant picker */}
      {variantPicker && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-lg">{variantPicker.product_name}</h2>
              <button onClick={() => setVariantPicker(null)}><MdClose /></button>
            </div>
            <div className="space-y-2">
              {variantPicker.product_variants
                .filter(v => v.is_available)
                .map(v => (
                  <button key={v.id}
                    onClick={() => addToCart(variantPicker, v)}
                    className="w-full flex justify-between items-center border border-gray-200 rounded-xl px-4 py-3 hover:border-black transition-colors">
                    <span className="text-sm font-medium">{v.variant_name}</span>
                    <span className="text-sm font-bold">₱{v.price}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Receipt */}
      {receipt && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="px-6 pt-6 pb-4 text-center border-b border-gray-100">
              <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                <MdReceipt className="text-green-600 text-2xl" />
              </div>
              <h2 className="font-black text-lg text-green-700">Payment Successful!</h2>
              <p className="text-xs text-gray-400 font-mono mt-1">TXN: {receipt.id?.slice(0, 12).toUpperCase()}</p>
            </div>
            <div className="px-6 py-4 space-y-2 max-h-48 overflow-y-auto">
              {receipt.cartItems?.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-gray-700">
                    {item.product_name}{item.variant_name ? ` (${item.variant_name})` : ''}
                    <span className="text-gray-400 ml-1">×{item.qty}</span>
                  </span>
                  <span className="font-semibold">₱{(item.price * item.qty).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="px-6 py-4 border-t border-gray-100 space-y-2">
              <div className="flex justify-between font-black text-xl">
                <span>Total</span>
                <span>₱{receipt.total_amount?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-500">
                <span>Processed by</span>
                <span className="font-semibold">{profile?.first_name} {profile?.last_name}</span>
              </div>
            </div>
            <div className="px-6 pb-6">
              <button onClick={() => setReceipt(null)} className="btn w-full rounded-full text-white" style={{ backgroundColor: '#204226' }}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 border border-gray-200 rounded-2xl bg-white overflow-hidden shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <div className="flex rounded-full bg-gray-100 p-1">
              {tabs.map(tab => (
                <button key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2 text-sm font-bold rounded-full transition-all
                    ${activeTab === tab ? 'bg-white shadow text-black' : 'text-gray-500 hover:text-gray-700'}`}>
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <span className="loading loading-spinner loading-md text-gray-300" />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filtered.map(product => {
                  const stock = stockOf(product.id);
                  const isOutOfStock = stock <= 0;
                  const inCartQty = cart.filter(c => c.id === product.id).reduce((s, c) => s + c.qty, 0);
                  return (
                    <div key={product.id}
                      onClick={() => !isOutOfStock && handleProductClick(product)}
                      className={`relative border-2 rounded-2xl p-4 transition-all
                        ${isOutOfStock
                          ? 'border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed'
                          : inCartQty > 0
                            ? 'border-black bg-black/5 cursor-pointer'
                            : 'border-gray-200 hover:border-gray-400 cursor-pointer hover:shadow-sm'}`}>
                      {inCartQty > 0 && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-black text-white text-xs font-black flex items-center justify-center">
                          {inCartQty}
                        </div>
                      )}
                      <p className="font-bold text-sm truncate">{product.product_name}</p>
                      <p className="text-gray-600 font-semibold text-sm mt-0.5">
                        {hasVariants(product) ? 'Multiple prices' : `₱${product.price}`}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                          ${stock > 10 ? 'bg-green-100 text-green-700' : stock > 0 ? 'bg-orange-100 text-orange-600' : 'bg-red-100 text-red-600'}`}>
                          {isOutOfStock ? 'Out of Stock' : `Stock: ${stock}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {filtered.length === 0 && (
                  <div className="col-span-2 text-center py-12 text-gray-400">
                    <p className="text-sm">No products in this category.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border border-gray-200 rounded-2xl bg-white overflow-hidden shadow-sm flex flex-col">
          <div className="px-5 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <p className="font-bold text-sm flex items-center gap-2">
              <FaShoppingCart className="text-gray-400" />
              Order ({cart.length})
            </p>
            {cart.length > 0 && (
              <button onClick={clearCart} className="text-xs text-red-400 hover:text-red-600 font-medium flex items-center gap-1">
                <MdDelete className="text-sm" /> Clear
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2 min-h-48">
            {cart.length === 0 ? (
              <div className="text-center py-10 text-gray-300">
                <FaShoppingCart className="text-4xl mx-auto mb-2" />
                <p className="text-sm text-gray-400">No items added yet</p>
              </div>
            ) : cart.map(item => (
              <div key={item.cartKey} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{item.product_name}</p>
                  <p className="text-xs text-gray-400">{item.variant_name || `₱${item.price} each`}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => updateQty(item.cartKey, -1)}
                    className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center text-sm font-bold hover:bg-gray-200">−</button>
                  <span className="text-sm font-black w-5 text-center">{item.qty}</span>
                  <button onClick={() => updateQty(item.cartKey, 1)}
                    className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center text-sm font-bold hover:bg-gray-200">+</button>
                </div>
                <p className="text-sm font-black w-16 text-right">₱{(item.price * item.qty).toFixed(2)}</p>
                <button onClick={() => updateQty(item.cartKey, -item.qty)} className="text-red-400 hover:text-red-600">
                  <MdDelete className="text-base" />
                </button>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-gray-100 space-y-3">
            <div className="flex justify-between font-black text-lg">
              <span>Total</span>
              <span>₱{total.toFixed(2)}</span>
            </div>
            <div className="space-y-2">
              <button onClick={() => handlePayment('Cash')} disabled={processing || cart.length === 0}
                className="btn w-full rounded-full gap-2 bg-gray-900 text-white hover:bg-black border-none disabled:opacity-40">
                {processing ? <span className="loading loading-spinner loading-sm" /> : <FaMoneyBillWave className="text-green-400" />}
                Pay with Cash
              </button>
              <button onClick={() => handlePayment('GCash')} disabled={processing || cart.length === 0}
                className="btn w-full rounded-full gap-2 bg-blue-600 text-white hover:bg-blue-700 border-none disabled:opacity-40">
                {processing ? <span className="loading loading-spinner loading-sm" /> : <FaMobileAlt />}
                Pay with GCash
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default POS;
