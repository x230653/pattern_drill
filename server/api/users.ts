// server/api/users.ts
export default defineEventHandler((event) => {
    // 喺度你可以連線 Database，或者處理商業邏輯
    return {
        success: true,
        users: [
            { id: 1, name: 'Alice' },
            { id: 2, name: 'Bob' }
        ]
    }
})