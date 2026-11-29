import { create } from "zustand";

import {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
} from "../services/cart.service";

import {
  normalizeCart,
  getErrorMessage,
} from "../utils/checkoutUtils";

const useCartStore = create((set, get) => ({
  cart: null,
  items: [],
  itemCount: 0,
  loading: false,
  updating: false,
  error: "",

  loadCart: async () => {
    set({
      loading: true,
      error: "",
    });

    try {
      const result = await getCart();

      const cart = normalizeCart(result);

      set({
        cart,
        items: cart.items,
        itemCount: cart.items.length,
        loading: false,
      });

      return cart;
    } catch (error) {
      set({
        error: getErrorMessage(error),
        loading: false,
      });

      throw error;
    }
  },

  addItem: async (payload) => {
    set({
      updating: true,
      error: "",
    });

    try {
      await addCartItem(payload);

      return await get().loadCart();
    } catch (error) {
      set({
        error: getErrorMessage(error),
      });

      throw error;
    } finally {
      set({ updating: false });
    }
  },

  updateQuantity: async (
    itemId,
    quantity
  ) => {
    if (get().updating) return;

    set({
      updating: true,
      error: "",
    });

    try {
      await updateCartItem(
        itemId,
        quantity
      );

      return await get().loadCart();
    } catch (error) {
      set({
        error: getErrorMessage(error),
      });

      throw error;
    } finally {
      set({ updating: false });
    }
  },

  removeItem: async (itemId) => {
    if (get().updating) return;

    set({
      updating: true,
      error: "",
    });

    try {
      await removeCartItem(itemId);

      return await get().loadCart();
    } catch (error) {
      set({
        error: getErrorMessage(error),
      });

      throw error;
    } finally {
      set({ updating: false });
    }
  },

  clearError: () => {
    set({ error: "" });
  },

  resetCart: () => {
    set({
      cart: null,
      items: [],
      itemCount: 0,
      loading: false,
      updating: false,
      error: "",
    });
  },
}));

export default useCartStore;