import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Đang tiến hành làm sạch dữ liệu cũ trong cơ sở dữ liệu...');
  // Xóa các dữ liệu cũ để tránh trùng lặp khi chạy lại hạt giống (seeder)
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.product.deleteMany({});
  
  console.log('🛍️ Bắt đầu đưa các sản phẩm thời trang cao cấp của N&N Studio vào database...');

  const products = [
    {
      name: 'N&N Premium Silk Trench Coat',
      description: 'ຊຸດເສື້ອກັນໜາວຜ້າໄໝລະດັບພຣີມ່ຽມ - Áo khoác dáng dài chất liệu lụa satin cao cấp với thiết kế thắt eo tôn dáng, sang trọng và thanh lịch tuyệt đối.',
      price: 1250000, // Tiền LAK hoặc VND tùy thích (để mức sang trọng)
      stock: 25,
      category: 'Jackets',
      imageUrl: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=600&auto=format&fit=crop',
      featured: true,
    },
    {
      name: 'Modern Lao Tradition Blouse',
      description: 'ເສື້ອໄໝລາວປະຍຸກຍຸກໃໝ່ - Áo kiểu lụa truyền thống Lào cách tân trẻ trung, đính cúc thủ công tinh tế. Hoàn hảo cho cả dịp lễ hội và công sở.',
      price: 680000,
      stock: 40,
      category: 'Shirts',
      imageUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=600&auto=format&fit=crop',
      featured: true,
    },
    {
      name: 'Linen Casual Summer Blazer',
      description: 'ເສື້ອເບຼເຊີຜ້າລິນິນລະບາຍອາກາດໄດ້ດີ - Áo Blazer mỏng mát chất liệu 100% linen hữu cơ tự nhiên, thoáng khí, phom dáng tự do phóng khoáng.',
      price: 890000,
      stock: 15,
      category: 'Jackets',
      imageUrl: 'https://images.unsplash.com/photo-1548624149-f9b1859aa7d0?q=80&w=600&auto=format&fit=crop',
      featured: false,
    },
    {
      name: 'Elysian Satin Wrap Dress',
      description: 'ຊຸດກະໂປງຍາວຜ້າຊາຕິນເຫຼື້ອມງາມ - Đầm quấn satin dáng dài mềm mại thướt tha, chất vải bóng nhẹ nhàng sang trọng, phù hợp cho những bữa tiệc tối lãng mạn.',
      price: 1100000,
      stock: 20,
      category: 'Dresses',
      imageUrl: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=600&auto=format&fit=crop',
      featured: true,
    },
    {
      name: 'Minimalist Signature White Tee',
      description: 'ເສື້ອຢືດຂາວຄລາສສິກພິມໂລໂກ້ N&N - Áo thun trắng cơ bản phom oversize thêu chữ ký N&N tinh tế trước ngực. Chất cotton 100% dày dặn co giãn 4 chiều.',
      price: 290000,
      stock: 100,
      category: 'Shirts',
      imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop',
      featured: false,
    },
    {
      name: 'Urban Autumn Knit Cardigan',
      description: 'ເສື້ອຄາດິແກນຖັກຜ້າຂົນສັດອົບອຸ່ນ - Áo len cardigan dệt kim phong cách thu đông thanh lịch Hàn Quốc, sợi len tự nhiên cực mềm mịn giữ nhiệt tốt.',
      price: 520000,
      stock: 30,
      category: 'Shirts',
      imageUrl: 'https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?q=80&w=600&auto=format&fit=crop',
      featured: false,
    },
    {
      name: 'N&N Modern Slim-Fit Chinos',
      description: 'ໂສ້ງຂາຍາວຊິໂນຊົງເຂົ້າຮູບທັນສະໄໝ - Quần tây Chino phom Slim-fit trẻ trung năng động. Vải kaki cotton co giãn nhẹ, giữ phom cực tốt sau nhiều lần giặt.',
      price: 450000,
      stock: 50,
      category: 'Pants',
      imageUrl: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=600&auto=format&fit=crop',
      featured: true,
    },
    {
      name: 'N&N Luxury Leather Phone Case',
      description: 'ເຄສໂທລະສັບໜັງແທ້ລະດັບຫຼູຫຼາ - Ốp lưng điện thoại làm bằng chất liệu da Alcantara cao cấp sang trọng, chống va đập, ôm khít phom máy cực đỉnh.',
      price: 180000,
      stock: 80,
      category: 'Accessories',
      imageUrl: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?q=80&w=600&auto=format&fit=crop',
      featured: true,
    },
    {
      name: 'Elysian Urban Leather Sneakers',
      description: 'ເກີບຜ້າໃບໜັງແທ້ແບບສະປອດ - Giày thể thao Sneakers da bò nguyên tấm 100%, thiết kế tối giản thanh lịch phù hợp cho cả đi chơi lẫn đi làm.',
      price: 950000,
      stock: 20,
      category: 'Shoes',
      imageUrl: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=600&auto=format&fit=crop',
      featured: true,
    },
  ];

  for (const item of products) {
    const product = await prisma.product.create({
      data: item,
    });
    console.log(`✅ Đã thêm sản phẩm thành công: ${product.name}`);
  }

  console.log('🎉 Quá trình nạp dữ liệu mẫu hoàn tất tuyệt vời!');
}

main()
  .catch((e) => {
    console.error('❌ Lỗi xảy ra khi seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    // Đóng kết nối database sau khi hoàn thành
    await prisma.$disconnect();
  });
